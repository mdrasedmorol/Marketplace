import { asc } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { categories } from '@/db/schema';
import { ListingForm } from '@/components/ListingForm';

export const dynamic = 'force-dynamic';

export default async function SellPage() {
  await ensureDbReady();
  const cats = await db.select().from(categories).orderBy(asc(categories.sortOrder));
  return <ListingForm cats={cats} />;
}
