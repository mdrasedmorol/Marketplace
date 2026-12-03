import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { auditLogs, listingImages, listings } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { getListingBySlugOrId } from '@/lib/listings-query';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const item = await getListingBySlugOrId(id);
  if (!item) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json({ listing: item });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDbReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await context.params;
    const listingId = Number(id);
    const [existing] = await db
      .select()
      .from(listings)
      .where(eq(listings.id, listingId))
      .limit(1);

    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const isMod = user.role === 'ADMIN' || user.role === 'MODERATOR';
    if (existing.sellerId !== user.id && !isMod) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const updates: Partial<typeof listings.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (typeof body.title === 'string') updates.title = body.title.trim();
    if (typeof body.description === 'string') updates.description = body.description.trim();
    if (typeof body.price === 'number') updates.price = Math.max(10, Math.round(body.price));
    if (typeof body.quantity === 'number') updates.quantity = Math.max(0, Math.round(body.quantity));
    if (typeof body.isNegotiable === 'boolean') updates.isNegotiable = body.isNegotiable;
    if (typeof body.condition === 'string') updates.condition = body.condition;
    if (typeof body.warranty === 'string') updates.warranty = body.warranty;
    if (typeof body.returnPolicy === 'string') updates.returnPolicy = body.returnPolicy;
    if (body.attributes && typeof body.attributes === 'object') updates.attributes = body.attributes;

    // Renew listing extends expiry by 30 days
    if (body.renew === true) {
      updates.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      if (existing.status === 'EXPIRED' || existing.status === 'SOLD') {
        updates.status = 'ACTIVE';
      }
    }

    if (typeof body.status === 'string') {
      const allowedSellerStatuses = ['DRAFT', 'ACTIVE', 'SOLD', 'EXPIRED'];
      if (isMod || allowedSellerStatuses.includes(body.status)) {
        updates.status = body.status;
      }
    }

    const [updated] = await db
      .update(listings)
      .set(updates)
      .where(eq(listings.id, listingId))
      .returning();

    if (Array.isArray(body.images) && body.images.length > 0) {
      await db.delete(listingImages).where(eq(listingImages.listingId, listingId));
      await db.insert(listingImages).values(
        body.images.map((url: string, idx: number) => ({
          listingId,
          url,
          position: idx,
        }))
      );
    }

    await db.insert(auditLogs).values({
      actorId: user.id,
      action: 'LISTING_UPDATED',
      entityType: 'LISTING',
      entityId: listingId,
      details: { status: updated.status },
    });

    return NextResponse.json({ ok: true, listing: updated });
  } catch (err) {
    console.error('PATCH /api/listings/[id] error:', err);
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const listingId = Number(id);
  const [existing] = await db
    .select()
    .from(listings)
    .where(eq(listings.id, listingId))
    .limit(1);

  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (existing.sellerId !== user.id && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await db.delete(listings).where(eq(listings.id, listingId));
  return NextResponse.json({ ok: true });
}
