import { asc } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { categories } from '@/db/schema';
import { queryListings } from '@/lib/listings-query';
import { getServerLocation } from '@/lib/server-i18n';
import { HomeClient } from '@/components/HomeClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  await ensureDbReady();
  const location = await getServerLocation();

  const [cats, allActive] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder)),
    queryListings({ status: 'ACTIVE', limit: 24 }),
  ]);

  const featured = allActive.filter((l) => l.isFeatured).slice(0, 4);
  const nearYou =
    location !== 'all'
      ? allActive.filter((l) => l.division.toLowerCase() === location.toLowerCase())
      : [];

  return (
    <HomeClient
      cats={cats}
      featured={featured}
      allActive={allActive}
      nearYou={nearYou}
    />
  );
}
