import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { reports } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

const schema = z.object({
  targetType: z.enum(['LISTING', 'USER', 'ORDER_DISPUTE', 'REVIEW']),
  targetId: z.number().int().positive(),
  reason: z.string().trim().min(3).max(200),
  details: z.string().trim().max(1000).optional(),
});

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'রিপোর্ট করতে লগইন করুন' }, { status: 401 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'রিপোর্টের সঠিক কারণ লিখুন' }, { status: 400 });
  }

  const [created] = await db
    .insert(reports)
    .values({
      reporterId: user.id,
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      reason: parsed.data.reason,
      details: parsed.data.details || null,
    })
    .returning();

  return NextResponse.json({ ok: true, report: created }, { status: 201 });
}
