import { NextResponse } from 'next/server';
import { desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import {
  categories,
  favorites,
  listingImages,
  listings,
  orderItems,
  orders,
  payouts,
  promotions,
  sellerProfiles,
  users,
  walletTransactions,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { slugify } from '@/lib/format';
import { queryListings } from '@/lib/listings-query';

export async function GET() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let [sp] = await db
    .select()
    .from(sellerProfiles)
    .where(eq(sellerProfiles.userId, user.id))
    .limit(1);

  if (!sp) {
    [sp] = await db
      .insert(sellerProfiles)
      .values({
        userId: user.id,
        shopName: user.name,
        slug: slugify(user.name),
      })
      .returning();
  }

  const myListings = await queryListings({ sellerId: user.id, status: 'ALL' });
  const sellerOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.sellerId, user.id))
    .orderBy(desc(orders.createdAt));

  const orderIds = sellerOrders.map((o) => o.id);
  const oItems =
    orderIds.length > 0
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
      : [];

  const buyerIds = Array.from(new Set(sellerOrders.map((o) => o.buyerId)));
  const buyerRows =
    buyerIds.length > 0
      ? await db.select().from(users).where(inArray(users.id, buyerIds))
      : [];
  const buyerMap = new Map(buyerRows.map((b) => [b.id, b.name]));

  const txns = await db
    .select()
    .from(walletTransactions)
    .where(eq(walletTransactions.sellerId, user.id))
    .orderBy(desc(walletTransactions.createdAt))
    .limit(30);

  const payoutRows = await db
    .select()
    .from(payouts)
    .where(eq(payouts.sellerId, user.id))
    .orderBy(desc(payouts.createdAt));

  const listingIds = myListings.map((l) => l.id);
  const favRows =
    listingIds.length > 0
      ? await db.select().from(favorites).where(inArray(favorites.listingId, listingIds))
      : [];

  const totalViews = myListings.reduce((s, l) => s + l.viewsCount, 0);

  return NextResponse.json({
    sellerProfile: sp,
    stats: {
      activeListings: myListings.filter((l) => l.status === 'ACTIVE').length,
      totalListings: myListings.length,
      totalViews,
      totalFavorites: favRows.length,
      pendingOrders: sellerOrders.filter((o) => ['PENDING', 'CONFIRMED', 'SHIPPED'].includes(o.orderStatus)).length,
      walletBalance: sp.walletBalance,
      escrowBalance: sp.escrowBalance,
    },
    listings: myListings,
    orders: sellerOrders.map((o) => ({
      ...o,
      buyerName: buyerMap.get(o.buyerId) || 'Buyer',
      items: oItems.filter((i) => i.orderId === o.id),
    })),
    transactions: txns,
    payouts: payoutRows,
  });
}

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();

  // 1. Update shop profile / submit NID & trade license verification
  if (body.action === 'UPDATE_SHOP') {
    const [sp] = await db
      .select()
      .from(sellerProfiles)
      .where(eq(sellerProfiles.userId, user.id))
      .limit(1);

    if (!sp) return NextResponse.json({ error: 'Seller profile not found' }, { status: 404 });

    const updates: Partial<typeof sellerProfiles.$inferInsert> = {};
    if (typeof body.shopName === 'string' && body.shopName.trim().length >= 2) {
      updates.shopName = body.shopName.trim();
    }
    if (typeof body.bio === 'string') updates.bio = body.bio.trim();
    if (typeof body.payoutMethod === 'string') updates.payoutMethod = body.payoutMethod;
    if (typeof body.payoutAccount === 'string') updates.payoutAccount = body.payoutAccount.trim();
    if (typeof body.nidNumber === 'string' && body.nidNumber.trim()) {
      updates.nidNumber = body.nidNumber.trim();
      if (sp.verificationStatus !== 'VERIFIED') {
        updates.verificationStatus = 'PENDING';
      }
    }
    if (typeof body.tradeLicense === 'string') {
      updates.tradeLicense = body.tradeLicense.trim() || null;
    }

    const [updated] = await db
      .update(sellerProfiles)
      .set(updates)
      .where(eq(sellerProfiles.id, sp.id))
      .returning();

    return NextResponse.json({ ok: true, sellerProfile: updated });
  }

  // 2. Request Payout
  if (body.action === 'REQUEST_PAYOUT') {
    const amount = Math.round(Number(body.amount));
    const [sp] = await db
      .select()
      .from(sellerProfiles)
      .where(eq(sellerProfiles.userId, user.id))
      .limit(1);

    if (!sp || !amount || amount < 100 || amount > sp.walletBalance) {
      return NextResponse.json(
        { error: 'সঠিক পেআউট পরিমাণ দিন (সর্বনিম্ন ৳ ১০০ এবং ব্যালেন্সের মধ্যে)' },
        { status: 400 }
      );
    }

    const accountInfo = String(body.accountInfo || sp.payoutAccount || user.phone).trim();
    const method = String(body.method || sp.payoutMethod || 'BKASH');

    await db
      .update(sellerProfiles)
      .set({ walletBalance: sp.walletBalance - amount })
      .where(eq(sellerProfiles.id, sp.id));

    const [payout] = await db
      .insert(payouts)
      .values({
        sellerId: user.id,
        amount,
        method,
        accountInfo,
        status: 'PENDING',
      })
      .returning();

    await db.insert(walletTransactions).values({
      sellerId: user.id,
      amount: -amount,
      type: 'PAYOUT_DEBIT',
      description: `Payout request #${payout.id} via ${method} (${accountInfo})`,
    });

    return NextResponse.json({ ok: true, payout });
  }

  // 3. Boost / Feature a listing (Monetization)
  if (body.action === 'BOOST_LISTING') {
    const listingId = Number(body.listingId);
    const fee = 350;
    const [listing] = await db
      .select()
      .from(listings)
      .where(eq(listings.id, listingId))
      .limit(1);

    if (!listing || listing.sellerId !== user.id) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    const endsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await db
      .update(listings)
      .set({ isFeatured: true, featuredUntil: endsAt })
      .where(eq(listings.id, listing.id));

    await db.insert(promotions).values({
      listingId: listing.id,
      sellerId: user.id,
      type: 'FEATURED_7D',
      amountPaid: fee,
      endsAt,
    });

    await db.insert(walletTransactions).values({
      sellerId: user.id,
      amount: -fee,
      type: 'PROMOTION_FEE',
      description: `7-day Featured Boost for "${listing.title}"`,
    });

    return NextResponse.json({ ok: true });
  }

  // 4. Bulk CSV Import for shopkeepers (PRD 3.8)
  if (body.action === 'BULK_CSV') {
    const csvText = String(body.csv || '').trim();
    if (!csvText) {
      return NextResponse.json({ error: 'CSV ডেটা খালি' }, { status: 400 });
    }

    const allCats = await db.select().from(categories);
    const catBySlug = new Map(allCats.map((c) => [c.slug, c.id]));
    const fallbackCatId = allCats[0]?.id || 1;

    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    // Expect header or rows: title,categorySlug,condition,price,quantity,description
    const startIdx = lines[0]?.toLowerCase().startsWith('title,') ? 1 : 0;
    let createdCount = 0;
    const future30 = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    for (let i = startIdx; i < lines.length && i < 50; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      if (cols.length < 4) continue;
      const [title, catSlug, cond, priceStr, qtyStr, descText] = cols;
      const price = Math.round(Number(priceStr));
      if (!title || !price || price < 10) continue;

      const [created] = await db
        .insert(listings)
        .values({
          sellerId: user.id,
          categoryId: catBySlug.get(catSlug) || fallbackCatId,
          title,
          slug: slugify(title),
          description: descText || `${title} — নতুন স্টক উপলব্ধ।`,
          condition: ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR'].includes(cond) ? cond : 'NEW',
          price,
          quantity: Math.max(1, Number(qtyStr) || 1),
          division: user.division || 'dhaka',
          district: user.district || 'Dhaka',
          area: user.area || 'Mirpur',
          status: 'ACTIVE',
          expiresAt: future30,
        })
        .returning();

      await db.insert(listingImages).values({
        listingId: created.id,
        url: '/demo/panjabi-1.svg',
        position: 0,
      });
      createdCount++;
    }

    return NextResponse.json({ ok: true, createdCount });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
