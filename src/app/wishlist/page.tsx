import { desc, eq, inArray } from 'drizzle-orm';
import Link from 'next/link';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { favorites, recentlyViewed, savedSearches } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { getServerLang } from '@/lib/server-i18n';
import { queryListings } from '@/lib/listings-query';
import { ListingCard } from '@/components/ListingCard';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function WishlistPage() {
  await ensureDbReady();
  const lang = await getServerLang();
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-3">{t(lang, 'wishlist')}</h1>
        <p className="text-slate-600 mb-6">
          {lang === 'bn'
            ? 'আপনার উইশলিস্ট ও সেভড সার্চ দেখতে লগইন করুন।'
            : 'Please login to view your wishlist and saved searches.'}
        </p>
        <Link
          href="/login"
          className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold"
        >
          {t(lang, 'login')}
        </Link>
      </div>
    );
  }

  const [favs, recents, searches, allListings] = await Promise.all([
    db.select().from(favorites).where(eq(favorites.userId, user.id)),
    db
      .select()
      .from(recentlyViewed)
      .where(eq(recentlyViewed.userId, user.id))
      .orderBy(desc(recentlyViewed.viewedAt))
      .limit(8),
    db
      .select()
      .from(savedSearches)
      .where(eq(savedSearches.userId, user.id))
      .orderBy(desc(savedSearches.createdAt)),
    queryListings({ status: 'ACTIVE' }),
  ]);

  const favIds = new Set(favs.map((f) => f.listingId));
  const favListings = allListings.filter((l) => favIds.has(l.id));
  const recentIds = recents.map((r) => r.listingId);
  const recentListings = recentIds
    .map((id) => allListings.find((l) => l.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <section>
        <h1 className="text-2xl font-bold text-slate-900 mb-4">{t(lang, 'wishlist')}</h1>
        {favListings.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
            {lang === 'bn'
              ? 'এখনো কোনো পণ্য উইশলিস্টে যোগ করা হয়নি।'
              : 'No items in your wishlist yet.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {favListings.map((item) => (
              <ListingCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold text-slate-900 mb-4">{t(lang, 'savedSearches')}</h2>
        {searches.length === 0 ? (
          <p className="text-sm text-slate-500">
            {lang === 'bn' ? 'কোনো সেভড সার্চ নেই।' : 'No saved searches yet.'}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {searches.map((s) => (
              <Link
                key={s.id}
                href={`/search${s.queryParams || ''}`}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-sm font-medium text-slate-800 shadow-sm"
              >
                {s.name} →
              </Link>
            ))}
          </div>
        )}
      </section>

      {recentListings.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-slate-900 mb-4">{t(lang, 'recentlyViewed')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentListings.map((item) => (
              <ListingCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
