import { desc, eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { BadgeCheck, Clock, MapPin, ShoppingBag, Star } from 'lucide-react';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import { reviews, sellerProfiles, users } from '@/db/schema';
import { queryListings } from '@/lib/listings-query';
import { getServerLang } from '@/lib/server-i18n';
import { ListingCard } from '@/components/ListingCard';
import { formatNumber } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function ShopPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureDbReady();
  const { slug } = await params;
  const lang = await getServerLang();

  const [sp] = await db
    .select()
    .from(sellerProfiles)
    .where(eq(sellerProfiles.slug, slug))
    .limit(1);

  if (!sp) notFound();

  const [seller] = await db
    .select()
    .from(users)
    .where(eq(users.id, sp.userId))
    .limit(1);

  const [sellerListings, sellerReviews] = await Promise.all([
    queryListings({ sellerId: sp.userId, status: 'ACTIVE' }),
    db
      .select()
      .from(reviews)
      .where(eq(reviews.revieweeId, sp.userId))
      .orderBy(desc(reviews.createdAt))
      .limit(15),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Shop Header Banner */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
        <div className="h-36 sm:h-44 bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 relative">
          <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_top_right,#fff,transparent)]" />
        </div>
        <div className="px-6 pb-6 -mt-10 relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-lg flex items-center justify-center text-emerald-700">
              <ShoppingBag className="w-9 h-9" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-slate-900">{sp.shopName}</h1>
                {sp.verificationStatus === 'VERIFIED' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                    <BadgeCheck className="w-4 h-4" />
                    {lang === 'bn' ? 'ভেরিফাইড সেলার' : 'Verified Seller'}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 mt-1">{sp.bio || seller?.bio}</p>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {seller?.area}, {seller?.district}
                </span>
                <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {sp.avgRating.toFixed(1)} ({formatNumber(sp.reviewCount, lang)}{' '}
                  {lang === 'bn' ? 'রিভিউ' : 'reviews'})
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {lang === 'bn'
                    ? `গড় রেসপন্স ${formatNumber(sp.responseMinutes, lang)} মিনিট`
                    : `Avg response ${sp.responseMinutes}m`}
                </span>
                <span>
                  {lang === 'bn'
                    ? `মোট বিক্রি: ${formatNumber(sp.totalSales, lang)}`
                    : `Total Sales: ${sp.totalSales}`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Listings */}
      <section>
        <h2 className="text-xl font-bold text-slate-900 mb-4">
          {lang === 'bn'
            ? `স্টোরের পণ্যসমূহ (${formatNumber(sellerListings.length, lang)})`
            : `Store Listings (${sellerListings.length})`}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sellerListings.map((item) => (
            <ListingCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">
          {lang === 'bn' ? 'ক্রেতাদের রিভিউ' : 'Customer Reviews'}
        </h2>
        {sellerReviews.length === 0 ? (
          <p className="text-sm text-slate-500">
            {lang === 'bn' ? 'এখনো কোনো রিভিউ নেই।' : 'No reviews yet.'}
          </p>
        ) : (
          <div className="space-y-4">
            {sellerReviews.map((r) => (
              <div key={r.id} className="border-b last:border-b-0 border-slate-100 pb-3">
                <div className="flex items-center gap-1 text-amber-500 mb-1">
                  {Array.from({ length: r.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-slate-800">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
