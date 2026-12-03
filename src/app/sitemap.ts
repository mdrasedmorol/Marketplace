import type { MetadataRoute } from 'next';
import { queryListings } from '@/lib/listings-query';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const active = await queryListings({ status: 'ACTIVE', limit: 100 });

  return [
    { url: baseUrl, lastModified: new Date() },
    { url: `${baseUrl}/search`, lastModified: new Date() },
    { url: `${baseUrl}/safety`, lastModified: new Date() },
    ...active.map((l) => ({
      url: `${baseUrl}/listing/${l.slug}`,
      lastModified: new Date(l.updatedAt),
    })),
  ];
}
