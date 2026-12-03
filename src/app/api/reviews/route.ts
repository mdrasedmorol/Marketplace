import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { orders, reviews, sellerProfiles } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

const schema = z.object({
  orderId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(800),
});

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'সঠিক রেটিং (১–৫) ও মন্তব্য দিন' }, { status: 400 });
  }

  const { orderId, rating, comment } = parsed.data;
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order || order.orderStatus !== 'COMPLETED') {
    return NextResponse.json(
      { error: 'শুধু সম্পন্ন অর্ডারে রিভিউ দেওয়া যাবে' },
      { status: 400 }
    );
  }
  if (order.buyerId !== user.id && order.sellerId !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const [existing] = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.orderId, orderId), eq(reviews.reviewerId, user.id)))
    .limit(1);

  if (existing) {
    return NextResponse.json({ error: 'আপনি ইতিমধ্যে রিভিউ দিয়েছেন' }, { status: 409 });
  }

  const revieweeId = order.buyerId === user.id ? order.sellerId : order.buyerId;
  const [created] = await db
    .insert(reviews)
    .values({
      orderId,
      reviewerId: user.id,
      revieweeId,
      rating,
      comment,
    })
    .returning();

  // Recalculate seller avgRating
  const allReviews = await db
    .select()
    .from(reviews)
    .where(eq(reviews.revieweeId, revieweeId));
  const avg =
    allReviews.reduce((s, r) => s + r.rating, 0) / Math.max(1, allReviews.length);

  await db
    .update(sellerProfiles)
    .set({
      avgRating: Number(avg.toFixed(1)),
      reviewCount: allReviews.length,
    })
    .where(eq(sellerProfiles.userId, revieweeId));

  return NextResponse.json({ ok: true, review: created }, { status: 201 });
}
