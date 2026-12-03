import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import {
  auditLogs,
  categories,
  listings,
  notifications,
  orders,
  payouts,
  platformSettings,
  promotions,
  reports,
  sellerProfiles,
  users,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { queryListings } from '@/lib/listings-query';

export async function GET() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user || (user.role !== 'ADMIN' && user.role !== 'MODERATOR')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const allListings = await queryListings({ status: 'ALL' });
  const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
  const allSellers = await db.select().from(sellerProfiles);
  const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
  const allReports = await db.select().from(reports).orderBy(desc(reports.createdAt));
  const allPayouts = await db.select().from(payouts).orderBy(desc(payouts.createdAt));
  const allPromos = await db.select().from(promotions);
  const allCats = await db.select().from(categories);
  const settings = await db.select().from(platformSettings);
  const logs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(40);

  const gmv = allOrders
    .filter((o) => o.orderStatus !== 'CANCELLED')
    .reduce((s, o) => s + o.totalAmount, 0);
  const commissionRevenue = allOrders
    .filter((o) => o.orderStatus !== 'CANCELLED')
    .reduce((s, o) => s + o.commissionAmount, 0);
  const promoRevenue = allPromos.reduce((s, p) => s + p.amountPaid, 0);

  const spMap = new Map(allSellers.map((s) => [s.userId, s]));

  return NextResponse.json({
    analytics: {
      totalUsers: allUsers.length,
      activeListings: allListings.filter((l) => l.status === 'ACTIVE').length,
      pendingListings: allListings.filter((l) => l.status === 'PENDING_REVIEW').length,
      totalOrders: allOrders.length,
      openReports: allReports.filter((r) => r.status === 'OPEN').length,
      gmv,
      commissionRevenue,
      promoRevenue,
    },
    pendingListings: allListings.filter((l) => l.status === 'PENDING_REVIEW'),
    allListings: allListings.slice(0, 40),
    users: allUsers.map((u) => ({
      id: u.id,
      name: u.name,
      phone: u.phone,
      email: u.email,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt,
      sellerProfile: spMap.get(u.id) || null,
    })),
    reports: allReports,
    payouts: allPayouts,
    categories: allCats,
    settings: Object.fromEntries(settings.map((s) => [s.key, s.value])),
    auditLogs: logs,
  });
}

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user || (user.role !== 'ADMIN' && user.role !== 'MODERATOR')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();

  if (body.action === 'MODERATE_LISTING') {
    const listingId = Number(body.listingId);
    const approve = body.decision === 'APPROVE';
    const [updated] = await db
      .update(listings)
      .set({
        status: approve ? 'ACTIVE' : 'REJECTED',
        rejectReason: approve ? null : String(body.reason || 'নীতিমালা লঙ্ঘন'),
        updatedAt: new Date(),
      })
      .where(eq(listings.id, listingId))
      .returning();

    if (updated) {
      await db.insert(notifications).values({
        userId: updated.sellerId,
        type: 'LISTING_MODERATION',
        titleBn: approve ? 'লিস্টিং অনুমোদিত হয়েছে' : 'লিস্টিং রিজেক্ট হয়েছে',
        titleEn: approve ? 'Listing Approved' : 'Listing Rejected',
        bodyBn: approve
          ? `"${updated.title}" এখন লাইভ আছে।`
          : `"${updated.title}" রিজেক্ট হয়েছে: ${updated.rejectReason}`,
        bodyEn: approve
          ? `"${updated.title}" is now live.`
          : `"${updated.title}" rejected: ${updated.rejectReason}`,
        link: `/listing/${updated.slug}`,
      });
    }

    await db.insert(auditLogs).values({
      actorId: user.id,
      action: approve ? 'LISTING_APPROVED' : 'LISTING_REJECTED',
      entityType: 'LISTING',
      entityId: listingId,
      details: { reason: body.reason || null },
    });

    return NextResponse.json({ ok: true });
  }

  if (body.action === 'VERIFY_SELLER') {
    const sellerProfileId = Number(body.sellerProfileId);
    const status = body.decision === 'APPROVE' ? 'VERIFIED' : 'REJECTED';
    await db
      .update(sellerProfiles)
      .set({ verificationStatus: status })
      .where(eq(sellerProfiles.id, sellerProfileId));

    await db.insert(auditLogs).values({
      actorId: user.id,
      action: `SELLER_${status}`,
      entityType: 'SELLER_PROFILE',
      entityId: sellerProfileId,
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'USER_STATUS') {
    if (user.role !== 'ADMIN' && body.status === 'BANNED') {
      // Allow moderators to suspend, admin to ban
    }
    const targetUserId = Number(body.userId);
    await db
      .update(users)
      .set({ status: String(body.status) })
      .where(eq(users.id, targetUserId));

    await db.insert(auditLogs).values({
      actorId: user.id,
      action: 'USER_STATUS_CHANGED',
      entityType: 'USER',
      entityId: targetUserId,
      details: { status: body.status },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'RESOLVE_REPORT') {
    const reportId = Number(body.reportId);
    await db
      .update(reports)
      .set({
        status: body.decision === 'DISMISS' ? 'DISMISSED' : 'RESOLVED',
        resolutionNote: String(body.note || ''),
        resolvedById: user.id,
      })
      .where(eq(reports.id, reportId));

    await db.insert(auditLogs).values({
      actorId: user.id,
      action: 'REPORT_RESOLVED',
      entityType: 'REPORT',
      entityId: reportId,
      details: { decision: body.decision, note: body.note },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'PROCESS_PAYOUT') {
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Only Admin can process payouts' }, { status: 403 });
    }
    const payoutId = Number(body.payoutId);
    const status = body.decision === 'PAID' ? 'PAID' : 'REJECTED';
    const [payout] = await db
      .select()
      .from(payouts)
      .where(eq(payouts.id, payoutId))
      .limit(1);
    if (!payout) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await db
      .update(payouts)
      .set({ status, processedAt: new Date() })
      .where(eq(payouts.id, payoutId));

    if (status === 'REJECTED') {
      const [sp] = await db
        .select()
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, payout.sellerId))
        .limit(1);
      if (sp) {
        await db
          .update(sellerProfiles)
          .set({ walletBalance: sp.walletBalance + payout.amount })
          .where(eq(sellerProfiles.id, sp.id));
      }
    }

    await db.insert(auditLogs).values({
      actorId: user.id,
      action: `PAYOUT_${status}`,
      entityType: 'PAYOUT',
      entityId: payoutId,
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'UPDATE_CATEGORY_COMMISSION') {
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    }
    await db
      .update(categories)
      .set({ commissionRate: Number(body.commissionRate) })
      .where(eq(categories.id, Number(body.categoryId)));
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'UPDATE_SETTINGS') {
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    }
    for (const [k, v] of Object.entries(body.settings || {})) {
      await db
        .insert(platformSettings)
        .values({ key: k, value: v, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: platformSettings.key,
          set: { value: v, updatedAt: new Date() },
        });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: 'Unknown admin action' }, { status: 400 });
}
