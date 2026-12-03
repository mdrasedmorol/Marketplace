'use client';

import React from 'react';
import Link from 'next/link';
import { BadgeCheck, Heart, MapPin, Sparkles } from 'lucide-react';
import { useMarketplace } from './MarketplaceProvider';
import { CONDITION_LABELS, formatPrice, formatRelativeTime } from '@/lib/format';
import { t } from '@/lib/i18n';
import type { HydratedListing } from '@/lib/listings-query';

export function ListingCard({ item }: { item: HydratedListing }) {
  const { lang, favoriteIds, toggleFavorite } = useMarketplace();
  const isFav = favoriteIds.includes(item.id);
  const cond = CONDITION_LABELS[item.condition] || CONDITION_LABELS.GOOD;
  const thumb = item.images[0]?.url || '/demo/iphone14-1.svg';

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col">
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        <Link href={`/listing/${item.slug}`} className="block w-full h-full">
          <img
            src={thumb}
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {item.isFeatured && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-slate-950 shadow-sm">
              <Sparkles className="w-3 h-3" />
              {t(lang, 'featuredBadge')}
            </span>
          )}
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cond.color}`}
          >
            {lang === 'bn' ? cond.bn : cond.en}
          </span>
        </div>

        {/* Wishlist Heart */}
        <button
          onClick={(e) => {
            e.preventDefault();
            toggleFavorite(item.id);
          }}
          aria-label="Toggle wishlist"
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur transition ${
            isFav
              ? 'bg-rose-500 text-white shadow'
              : 'bg-white/85 text-slate-700 hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
        </button>
      </div>

      <Link href={`/listing/${item.slug}`} className="p-3.5 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-xs text-emerald-700 font-medium mb-1">
            {lang === 'bn' ? item.category?.nameBn : item.category?.nameEn}
          </p>
          <h3 className="font-semibold text-sm sm:text-base text-slate-900 line-clamp-2 group-hover:text-emerald-700 transition">
            {item.title}
          </h3>
        </div>

        <div className="mt-3">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-lg font-bold text-slate-900">
              {formatPrice(item.price, lang)}
            </span>
            {item.originalPrice && item.originalPrice > item.price && (
              <span className="text-xs text-slate-400 line-through">
                {formatPrice(item.originalPrice, lang)}
              </span>
            )}
            {item.isNegotiable && (
              <span className="text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                {t(lang, 'negotiable')}
              </span>
            )}
          </div>

          <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 gap-2">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span className="truncate">
                {item.area}, {item.district}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0">
              {item.seller.verificationStatus === 'VERIFIED' && (
                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
              )}
              <span>{formatRelativeTime(item.createdAt, lang)}</span>
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
