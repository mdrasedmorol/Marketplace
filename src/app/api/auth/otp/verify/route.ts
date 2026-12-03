import { NextResponse } from 'next/server';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { otpCodes, users } from '@/db/schema';
import { setSessionCookie } from '@/lib/auth';

const schema = z.object({
  phone: z.string().trim().regex(/^01[3-9]\d{8}$/),
  code: z.string().trim().length(6),
  name: z.string().trim().min(2).max(60).optional(),
});

export async function POST(req: Request) {
  try {
    await ensureDbReady();
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'সঠিক মোবাইল নম্বর ও ৬ সংখ্যার OTP দিন' }, { status: 400 });
    }

    const { phone, code, name } = parsed.data;
    const now = new Date();

    const [validOtp] = await db
      .select()
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.phone, phone),
          eq(otpCodes.code, code),
          isNull(otpCodes.usedAt),
          gt(otpCodes.expiresAt, now)
        )
      )
      .orderBy(desc(otpCodes.createdAt))
      .limit(1);

    if (!validOtp) {
      return NextResponse.json({ error: 'OTP সঠিক নয় বা মেয়াদ শেষ হয়েছে' }, { status: 400 });
    }

    await db.update(otpCodes).set({ usedAt: now }).where(eq(otpCodes.id, validOtp.id));

    let [user] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
    if (!user) {
      const [created] = await db
        .insert(users)
        .values({
          phone,
          name: name || `ব্যবহারকারী ${phone.slice(-4)}`,
          phoneVerifiedAt: now,
          role: 'USER',
          status: 'ACTIVE',
        })
        .returning();
      user = created;
    } else if (user.status === 'BANNED' || user.status === 'DELETED') {
      return NextResponse.json({ error: 'এই অ্যাকাউন্টটি সক্রিয় নয়' }, { status: 403 });
    } else if (!user.phoneVerifiedAt) {
      await db.update(users).set({ phoneVerifiedAt: now }).where(eq(users.id, user.id));
    }

    await setSessionCookie(user.id, user.role);
    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('OTP verify error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
