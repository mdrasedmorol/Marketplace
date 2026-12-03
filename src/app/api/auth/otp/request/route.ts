import { NextResponse } from 'next/server';
import { and, desc, eq, gt } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { otpCodes } from '@/db/schema';

const schema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^01[3-9]\d{8}$/, 'সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)'),
});

export async function POST(req: Request) {
  try {
    await ensureDbReady();
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid phone number' },
        { status: 400 }
      );
    }

    const { phone } = parsed.data;
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recent = await db
      .select()
      .from(otpCodes)
      .where(and(eq(otpCodes.phone, phone), gt(otpCodes.createdAt, tenMinAgo)))
      .orderBy(desc(otpCodes.createdAt));

    if (recent.length >= 5) {
      return NextResponse.json(
        { error: 'অনেকবার চেষ্টা করেছেন। অনুগ্রহ করে ১০ মিনিট পর আবার চেষ্টা করুন।' },
        { status: 429 }
      );
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await db.insert(otpCodes).values({
      phone,
      code,
      expiresAt,
    });

    return NextResponse.json({
      ok: true,
      message: 'OTP পাঠানো হয়েছে',
      devOtp: code,
    });
  } catch (err) {
    console.error('OTP request error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
