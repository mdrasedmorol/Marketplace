import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { listings, recentlyViewed } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { getListingBySlugOrId, queryListings } from '@/lib/listings-query';
import { ListingDetailClient } from '@/components/ListingDetailClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getListingBySlugOrId(slug);
  if (!item) return { title: 'Listing Not Found' };

  return {
    title: `${item.title} — ৳${item.price} | হাটবাজার`,
    description: item.description.slice(0, 155),
    openGraph: {
      title: item.title,
      description: item.description.slice(0, 155),
      images: item.images[0]?.url ? [item.images[0].url] : [],
    },
  };
}

export default async function ListingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureDbReady();
  const { slug } = await params;
  const item = await getListingBySlugOrId(slug);
  if (!item) notFound();

  // Increment view count & record recently viewed
  await db
    .update(listings)
    .set({ viewsCount: sql`${listings.viewsCount} + 1` })
    .where(eq(listings.id, item.id));

  const user = await getCurrentUser();
  if (user) {
    await db
      .insert(recentlyViewed)
      .values({ userId: user.id, listingId: item.id, viewedAt: new Date() })
      .onConflictDoUpdate({
        target: [recentlyViewed.userId, recentlyViewed.listingId],
        set: { viewedAt: new Date() },
      });
  }

  const similarAll = await queryListings({
    category: item.category?.slug,
    status: 'ACTIVE',
    limit: 5,
  });
  const similar = similarAll.filter((s) => s.id !== item.id).slice(0, 4);

  return <ListingDetailClient listing={item} similar={similar} />;
}
