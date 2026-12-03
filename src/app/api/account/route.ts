import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { users } from '@/db/schema';
import { clearSessionCookie, getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const updates: Partial<typeof users.$inferInsert> = {};

  if (typeof body.name === 'string' && body.name.trim().length >= 2) {
    updates.name = body.name.trim();
  }
  if (typeof body.email === 'string') updates.email = body.email.trim() || null;
  if (typeof body.bio === 'string') updates.bio = body.bio.trim();
  if (typeof body.division === 'string') updates.division = body.division;
  if (typeof body.district === 'string') updates.district = body.district;
  if (typeof body.area === 'string') updates.area = body.area;
  if (typeof body.notifyMessages === 'boolean') updates.notifyMessages = body.notifyMessages;
  if (typeof body.notifyOrders === 'boolean') updates.notifyOrders = body.notifyOrders;
  if (typeof body.notifyPriceDrops === 'boolean') updates.notifyPriceDrops = body.notifyPriceDrops;

  if (typeof body.newPassword === 'string' && body.newPassword.length >= 6) {
    updates.passwordHash = await bcrypt.hash(body.newPassword, 10);
  }

  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, user.id))
    .returning();

  return NextResponse.json({ ok: true, user: updated });
}

export async function DELETE() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await db
    .update(users)
    .set({ status: 'DELETED' })
    .where(eq(users.id, user.id));
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
