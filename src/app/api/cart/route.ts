import { NextResponse } from 'next/server';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import {
  cartItems,
  listingImages,
  listings,
  listingVariants,
  sellerProfiles,
  users,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ items: [] });

  const rows = await db
    .select()
    .from(cartItems)
    .where(eq(cartItems.userId, user.id));

  if (rows.length === 0) return NextResponse.json({ items: [] });

  const enriched = [];
  for (const row of rows) {
    const [listing] = await db
      .select()
      .from(listings)
      .where(eq(listings.id, row.listingId))
      .limit(1);
    if (!listing || listing.status !== 'ACTIVE') continue;

    const [img] = await db
      .select()
      .from(listingImages)
      .where(eq(listingImages.listingId, listing.id))
      .limit(1);

    let variant = null;
    if (row.variantId) {
      const [v] = await db
        .select()
        .from(listingVariants)
        .where(eq(listingVariants.id, row.variantId))
        .limit(1);
      variant = v || null;
    }

    const [seller] = await db
      .select({ id: users.id, name: users.name })
      .from(users)
      .where(eq(users.id, listing.sellerId))
      .limit(1);
    const [sp] = await db
      .select({ shopName: sellerProfiles.shopName, slug: sellerProfiles.slug })
      .from(sellerProfiles)
      .where(eq(sellerProfiles.userId, listing.sellerId))
      .limit(1);

    enriched.push({
      id: row.id,
      listingId: listing.id,
      slug: listing.slug,
      title: listing.title,
      price: variant ? variant.price : listing.price,
      maxStock: variant ? variant.stock : listing.quantity,
      quantity: row.quantity,
      variantId: variant?.id || null,
      variantLabel: variant
        ? Object.entries(variant.options)
            .map(([k, v]) => `${k}: ${v}`)
            .join(', ')
        : null,
      image: img?.url || '/demo/iphone14-1.svg',
      sellerId: listing.sellerId,
      sellerName: sp?.shopName || seller?.name || 'Seller',
    });
  }

  return NextResponse.json({ items: enriched });
}

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'লগইন করুন' }, { status: 401 });

  const { listingId, variantId, quantity = 1 } = await req.json();
  const [listing] = await db
    .select()
    .from(listings)
    .where(eq(listings.id, Number(listingId)))
    .limit(1);

  if (!listing || listing.status !== 'ACTIVE') {
    return NextResponse.json({ error: 'পণ্যটি পাওয়া যায়নি' }, { status: 404 });
  }
  if (!listing.allowCheckout) {
    return NextResponse.json(
      { error: 'এই পণ্যটি শুধু ডাইরেক্ট ডিলের জন্য — বিক্রেতার সাথে চ্যাট করুন' },
      { status: 400 }
    );
  }
  if (listing.sellerId === user.id) {
    return NextResponse.json({ error: 'নিজের পণ্য কার্টে যোগ করা যাবে না' }, { status: 400 });
  }

  const vId = variantId ? Number(variantId) : null;
  const [existing] = await db
    .select()
    .from(cartItems)
    .where(
      and(
        eq(cartItems.userId, user.id),
        eq(cartItems.listingId, listing.id),
        vId ? eq(cartItems.variantId, vId) : isNull(cartItems.variantId)
      )
    )
    .limit(1);

  if (existing) {
    const newQty = Math.min(listing.quantity, existing.quantity + Number(quantity));
    await db.update(cartItems).set({ quantity: newQty }).where(eq(cartItems.id, existing.id));
  } else {
    await db.insert(cartItems).values({
      userId: user.id,
      listingId: listing.id,
      variantId: vId,
      quantity: Math.max(1, Number(quantity)),
    });
  }

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { cartItemId, quantity } = await req.json();
  const qty = Math.max(1, Number(quantity));
  await db
    .update(cartItems)
    .set({ quantity: qty })
    .where(and(eq(cartItems.id, Number(cartItemId)), eq(cartItems.userId, user.id)));

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await db
    .delete(cartItems)
    .where(and(eq(cartItems.id, id), eq(cartItems.userId, user.id)));
  return NextResponse.json({ ok: true });
}
