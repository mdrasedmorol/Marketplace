import { asc } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { categories } from '@/db/schema';
import { getListingBySlugOrId } from '@/lib/listings-query';
import { ListingForm } from '@/components/ListingForm';

export const dynamic = 'force-dynamic';

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await ensureDbReady();
  const { id } = await params;
  const [cats, existing] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder)),
    getListingBySlugOrId(id),
  ]);
  if (!existing) notFound();
  return <ListingForm cats={cats} existing={existing} />;
}
