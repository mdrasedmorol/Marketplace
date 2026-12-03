import { asc } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { categories } from '@/db/schema';
import { queryListings } from '@/lib/listings-query';
import { SearchClient } from '@/components/SearchClient';

export const dynamic = 'force-dynamic';

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await ensureDbReady();
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === 'string' ? sp[k] : '');

  const q = str('q');
  const category = str('category') || 'all';
  const condition = str('condition') || 'all';
  const minPrice = str('minPrice');
  const maxPrice = str('maxPrice');
  const division = str('division') || 'all';
  const verifiedOnly = str('verifiedOnly') === 'true';
  const negotiableOnly = str('negotiableOnly') === 'true';
  const dealType = str('dealType');
  const sort = str('sort') || 'relevance';

  const [cats, results] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder)),
    queryListings({
      q: q || undefined,
      category: category !== 'all' ? category : undefined,
      condition: condition !== 'all' ? condition : undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      division: division !== 'all' ? division : undefined,
      verifiedOnly,
      negotiableOnly,
      dealType: (dealType as 'direct' | 'checkout' | '') || undefined,
      sort: sort as 'relevance' | 'latest' | 'price_asc' | 'price_desc',
    }),
  ]);

  return (
    <SearchClient
      initialListings={results}
      cats={cats}
      initialParams={{
        q,
        category,
        condition,
        minPrice,
        maxPrice,
        division,
        verifiedOnly,
        negotiableOnly,
        dealType,
        sort,
      }}
    />
  );
}
