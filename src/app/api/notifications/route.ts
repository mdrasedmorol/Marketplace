import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { notifications } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ notifications: [] });

  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(30);

  return NextResponse.json({ notifications: rows });
}

export async function POST() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(eq(notifications.userId, user.id));
  return NextResponse.json({ ok: true });
}
