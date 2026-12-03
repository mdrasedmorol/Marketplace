import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { LANG_COOKIE, LOCATION_COOKIE } from '@/lib/server-i18n';

export async function POST(req: Request) {
  const body = await req.json();
  const cookieStore = await cookies();

  if (body.lang === 'bn' || body.lang === 'en') {
    cookieStore.set(LANG_COOKIE, body.lang, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
  }

  if (typeof body.location === 'string') {
    cookieStore.set(LOCATION_COOKIE, body.location, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
  }

  return NextResponse.json({ ok: true });
}
