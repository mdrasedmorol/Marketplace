'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Bike,
  BookOpen,
  Laptop,
  Lock,
  MessageSquare,
  Package,
  PlusCircle,
  Refrigerator,
  ShieldCheck,
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useMarketplace } from './MarketplaceProvider';
import { ListingCard } from './ListingCard';
import { t } from '@/lib/i18n';
import { getDivisionLabel } from '@/lib/locations';
import type { HydratedListing } from '@/lib/listings-query';
import type { categories } from '@/db/schema';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Smartphone,
  Laptop,
  Bike,
  Sofa,
  Shirt,
  Refrigerator,
  BookOpen,
  Package,
};

export function HomeClient({
  cats,
  featured,
  allActive,
  nearYou,
}: {
  cats: (typeof categories.$inferSelect)[];
  featured: HydratedListing[];
  allActive: HydratedListing[];
  nearYou: HydratedListing[];
}) {
  const { lang, location } = useMarketplace();
  const [tab, setTab] = useState<'ALL' | 'USED' | 'NEW'>('ALL');

  const filteredRecent = allActive.filter((item) => {
    if (tab === 'NEW') return item.condition === 'NEW';
    if (tab === 'USED') return item.condition !== 'NEW';
    return true;
  });

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-700/70 border border-emerald-500/40 text-emerald-100 text-xs font-semibold mb-4">
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              {lang === 'bn' ? 'বাংলাদেশের বিশ্বস্ত মার্কেটপ্লেস' : "Bangladesh's Trusted Marketplace"}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
              {t(lang, 'heroTitle')}
            </h1>
            <p className="mt-3 text-emerald-100 text-sm sm:text-base leading-relaxed">
              {t(lang, 'heroSubtitle')}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/search"
                className="px-5 py-2.5 rounded-xl bg-white text-emerald-900 font-bold text-sm hover:bg-emerald-50 transition shadow"
              >
                {t(lang, 'browseAll')}
              </Link>
              <Link
                href="/sell"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition shadow"
              >
                <PlusCircle className="w-4 h-4" />
                {t(lang, 'sellNow')}
              </Link>
            </div>
          </div>

          {/* Trust Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { icon: BadgeCheck, title: t(lang, 'trustVerified'), desc: t(lang, 'trustVerifiedDesc') },
              { icon: Lock, title: t(lang, 'trustEscrow'), desc: t(lang, 'trustEscrowDesc') },
              { icon: MessageSquare, title: t(lang, 'trustChat'), desc: t(lang, 'trustChatDesc') },
              { icon: Truck, title: t(lang, 'trustDirect'), desc: t(lang, 'trustDirectDesc') },
            ].map((item, idx) => (
              <div
                key={idx}
                className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-3.5 flex items-start gap-3"
              >
                <div className="p-2 rounded-xl bg-emerald-500/20 text-amber-300 shrink-0">
                  <item.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-white">{item.title}</h3>
                  <p className="text-xs text-emerald-100/80 mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">{t(lang, 'categoriesTitle')}</h2>
          <Link href="/search" className="text-sm font-semibold text-emerald-700 hover:underline">
            {t(lang, 'browseAll')} →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {cats.map((cat) => {
            const Icon = ICON_MAP[cat.icon] || Package;
            return (
              <Link
                key={cat.id}
                href={`/search?category=${cat.slug}`}
                className="bg-white border border-slate-200 hover:border-emerald-400 hover:shadow-md rounded-2xl p-4 flex flex-col items-center text-center gap-2.5 transition"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-xs sm:text-sm font-semibold text-slate-800 leading-snug">
                  {lang === 'bn' ? cat.nameBn : cat.nameEn}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Listings */}
      {featured.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              {t(lang, 'featuredListings')}
            </h2>
            <Link href="/search" className="text-sm font-semibold text-emerald-700 hover:underline">
              {t(lang, 'browseAll')} →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map((item) => (
              <ListingCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* Location-Aware Near You */}
      {location !== 'all' && nearYou.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-slate-900">
              {t(lang, 'nearYou')} ({getDivisionLabel(location, lang)})
            </h2>
            <Link
              href={`/search?division=${location}`}
              className="text-sm font-semibold text-emerald-700 hover:underline"
            >
              {t(lang, 'browseAll')} →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {nearYou.slice(0, 4).map((item) => (
              <ListingCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* Recent Listings with Used/New Tabs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <h2 className="text-xl font-bold text-slate-900">{t(lang, 'recentListings')}</h2>
          <div className="inline-flex bg-slate-200/70 p-1 rounded-xl self-start">
            {(['ALL', 'USED', 'NEW'] as const).map((key) => {
              const label =
                key === 'ALL' ? t(lang, 'allTab') : key === 'USED' ? t(lang, 'usedTab') : t(lang, 'newTab');
              return (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                    tab === key
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredRecent.map((item) => (
            <ListingCard key={item.id} item={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
