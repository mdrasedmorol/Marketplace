import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { eq, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { users } from '@/db/schema';
import { setSessionCookie } from '@/lib/auth';

const schema = z.object({
  identifier: z.string().trim().min(3), // phone or email
  password: z.string().min(4),
});

export async function POST(req: Request) {
  try {
    await ensureDbReady();
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'সঠিক তথ্য দিন' }, { status: 400 });
    }

    const { identifier, password } = parsed.data;
    const [user] = await db
      .select()
      .from(users)
      .where(or(eq(users.phone, identifier), eq(users.email, identifier)))
      .limit(1);

    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: 'ফোন/ইমেইল বা পাসওয়ার্ড ভুল' }, { status: 401 });
    }

    if (user.status === 'BANNED' || user.status === 'DELETED') {
      return NextResponse.json({ error: 'অ্যাকাউন্ট সাসপেন্ড বা ডিলিট করা হয়েছে' }, { status: 403 });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return NextResponse.json({ error: 'ফোন/ইমেইল বা পাসওয়ার্ড ভুল' }, { status: 401 });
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
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
