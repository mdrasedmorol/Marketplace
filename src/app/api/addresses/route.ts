import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { addresses } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ addresses: [] });

  const rows = await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, user.id))
    .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));

  return NextResponse.json({ addresses: rows });
}

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  if (!body.recipientName || !body.phone || !body.details) {
    return NextResponse.json({ error: 'সব তথ্য পূরণ করুন' }, { status: 400 });
  }

  if (body.isDefault) {
    await db
      .update(addresses)
      .set({ isDefault: false })
      .where(eq(addresses.userId, user.id));
  }

  const [created] = await db
    .insert(addresses)
    .values({
      userId: user.id,
      label: body.label || 'Home',
      recipientName: body.recipientName,
      phone: body.phone,
      division: body.division || 'dhaka',
      district: body.district || 'Dhaka',
      area: body.area || 'Mirpur',
      details: body.details,
      isDefault: Boolean(body.isDefault),
    })
    .returning();

  return NextResponse.json({ ok: true, address: created }, { status: 201 });
}

export async function DELETE(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get('id'));
  await db
    .delete(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, user.id)));
  return NextResponse.json({ ok: true });
}
