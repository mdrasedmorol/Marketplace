import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { favorites } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { queryListings } from '@/lib/listings-query';

export async function GET() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ listings: [] });

  const favs = await db
    .select({ listingId: favorites.listingId })
    .from(favorites)
    .where(eq(favorites.userId, user.id));
  const ids = new Set(favs.map((f) => f.listingId));
  const all = await queryListings({ status: 'ACTIVE' });
  return NextResponse.json({ listings: all.filter((l) => ids.has(l.id)) });
}

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'লগইন করুন' }, { status: 401 });

  const body = await req.json();
  const listingId = Number(body.listingId);
  if (!listingId) return NextResponse.json({ error: 'Invalid listingId' }, { status: 400 });

  const [existing] = await db
    .select()
    .from(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.listingId, listingId)))
    .limit(1);

  if (existing) {
    await db.delete(favorites).where(eq(favorites.id, existing.id));
    return NextResponse.json({ ok: true, favorited: false });
  }

  await db.insert(favorites).values({ userId: user.id, listingId });
  return NextResponse.json({ ok: true, favorited: true });
}
