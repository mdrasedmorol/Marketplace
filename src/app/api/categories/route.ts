import { NextResponse } from 'next/server';
import { asc } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { categories } from '@/db/schema';

export async function GET() {
  await ensureDbReady();
  const rows = await db.select().from(categories).orderBy(asc(categories.sortOrder));
  return NextResponse.json({ categories: rows });
}
