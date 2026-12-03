import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { users, sellerProfiles } from '@/db/schema';

export const SESSION_COOKIE = 'hb_session';

function getJwtSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET || 'haatbazar-dev-secret-change-in-production-2026';
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: number;
  role: string;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ userId: payload.userId, role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (typeof payload.userId === 'number' && typeof payload.role === 'string') {
      return { userId: payload.userId, role: payload.role };
    }
    return null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: number, role: string): Promise<void> {
  const token = await signSessionToken({ userId, role });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export type CurrentUser = typeof users.$inferSelect & {
  sellerProfile: typeof sellerProfiles.$inferSelect | null;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  await ensureDbReady();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user || user.status === 'BANNED' || user.status === 'DELETED') {
    return null;
  }

  const [sp] = await db
    .select()
    .from(sellerProfiles)
    .where(eq(sellerProfiles.userId, user.id))
    .limit(1);

  return {
    ...user,
    sellerProfile: sp ?? null,
  };
}
