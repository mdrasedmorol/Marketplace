import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { savedSearches } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ savedSearches: [] });

  const rows = await db
    .select()
    .from(savedSearches)
    .where(eq(savedSearches.userId, user.id))
    .orderBy(desc(savedSearches.createdAt));

  return NextResponse.json({ savedSearches: rows });
}

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { name, queryParams } = await req.json();
  if (!name || typeof queryParams !== 'string') {
    return NextResponse.json({ error: 'Invalid search data' }, { status: 400 });
  }

  const [created] = await db
    .insert(savedSearches)
    .values({ userId: user.id, name: String(name).slice(0, 80), queryParams })
    .returning();
  return NextResponse.json({ ok: true, savedSearch: created });
}

export async function DELETE(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get('id'));
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await db
    .delete(savedSearches)
    .where(and(eq(savedSearches.id, id), eq(savedSearches.userId, user.id)));
  return NextResponse.json({ ok: true });
}
