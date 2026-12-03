'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useMarketplace } from './MarketplaceProvider';
import { ListingCard } from './ListingCard';
import { t } from '@/lib/i18n';
import { BD_LOCATIONS } from '@/lib/locations';
import type { HydratedListing } from '@/lib/listings-query';
import type { categories } from '@/db/schema';

export function SearchClient({
  initialListings,
  cats,
  initialParams,
}: {
  initialListings: HydratedListing[];
  cats: (typeof categories.$inferSelect)[];
  initialParams: {
    q: string;
    category: string;
    condition: string;
    minPrice: string;
    maxPrice: string;
    division: string;
    verifiedOnly: boolean;
    negotiableOnly: boolean;
    dealType: string;
    sort: string;
  };
}) {
  const router = useRouter();
  const { lang, user, showToast } = useMarketplace();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [q, setQ] = useState(initialParams.q);
  const [category, setCategory] = useState(initialParams.category);
  const [condition, setCondition] = useState(initialParams.condition);
  const [minPrice, setMinPrice] = useState(initialParams.minPrice);
  const [maxPrice, setMaxPrice] = useState(initialParams.maxPrice);
  const [division, setDivision] = useState(initialParams.division);
  const [verifiedOnly, setVerifiedOnly] = useState(initialParams.verifiedOnly);
  const [negotiableOnly, setNegotiableOnly] = useState(initialParams.negotiableOnly);
  const [dealType, setDealType] = useState(initialParams.dealType);
  const [sort, setSort] = useState(initialParams.sort);

  const applyFilters = (overrides?: Partial<typeof initialParams>) => {
    const state = {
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
      ...overrides,
    };
    const params = new URLSearchParams();
    if (state.q.trim()) params.set('q', state.q.trim());
    if (state.category && state.category !== 'all') params.set('category', state.category);
    if (state.condition && state.condition !== 'all') params.set('condition', state.condition);
    if (state.minPrice) params.set('minPrice', state.minPrice);
    if (state.maxPrice) params.set('maxPrice', state.maxPrice);
    if (state.division && state.division !== 'all') params.set('division', state.division);
    if (state.verifiedOnly) params.set('verifiedOnly', 'true');
    if (state.negotiableOnly) params.set('negotiableOnly', 'true');
    if (state.dealType) params.set('dealType', state.dealType);
    if (state.sort) params.set('sort', state.sort);

    setMobileOpen(false);
    router.push(`/search?${params.toString()}`);
  };

  const resetFilters = () => {
    setQ('');
    setCategory('all');
    setCondition('all');
    setMinPrice('');
    setMaxPrice('');
    setDivision('all');
    setVerifiedOnly(false);
    setNegotiableOnly(false);
    setDealType('');
    setSort('relevance');
    router.push('/search');
  };

  const handleSaveSearch = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    const label = q.trim() || (category !== 'all' ? category : 'All Listings');
    const queryStr = typeof window !== 'undefined' ? window.location.search : '';
    const res = await fetch('/api/saved-searches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: label, queryParams: queryStr }),
    });
    if (res.ok) {
      showToast(lang === 'bn' ? 'সার্চ সেভ করা হয়েছে!' : 'Search saved!');
    }
  };

  const filterSidebar = (
    <div className="space-y-5 text-sm">
      <div>
        <label className="font-semibold text-slate-800 block mb-1.5">
          {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
        </label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none focus:border-emerald-500"
        >
          <option value="all">{lang === 'bn' ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
          {cats.map((c) => (
            <option key={c.id} value={c.slug}>
              {lang === 'bn' ? c.nameBn : c.nameEn}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="font-semibold text-slate-800 block mb-1.5">
          {t(lang, 'condition')}
        </label>
        <select
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none focus:border-emerald-500"
        >
          <option value="all">{lang === 'bn' ? 'সব কন্ডিশন' : 'Any Condition'}</option>
          <option value="NEW">{lang === 'bn' ? 'নতুন (New)' : 'Brand New'}</option>
          <option value="USED">{lang === 'bn' ? 'সব পুরাতন (Used)' : 'All Used'}</option>
          <option value="LIKE_NEW">{lang === 'bn' ? 'লাইক-নিউ' : 'Like New'}</option>
          <option value="GOOD">{lang === 'bn' ? 'ভালো' : 'Good'}</option>
          <option value="FAIR">{lang === 'bn' ? 'ব্যবহারযোগ্য' : 'Fair'}</option>
        </select>
      </div>

      <div>
        <label className="font-semibold text-slate-800 block mb-1.5">
          {t(lang, 'priceRange')}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder={lang === 'bn' ? 'সর্বনিম্ন' : 'Min'}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-emerald-500"
          />
          <input
            type="number"
            placeholder={lang === 'bn' ? 'সর্বোচ্চ' : 'Max'}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div>
        <label className="font-semibold text-slate-800 block mb-1.5">
          {t(lang, 'location')}
        </label>
        <select
          value={division}
          onChange={(e) => setDivision(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none focus:border-emerald-500"
        >
          <option value="all">{t(lang, 'allBangladesh')}</option>
          {BD_LOCATIONS.map((d) => (
            <option key={d.id} value={d.id}>
              {lang === 'bn' ? d.nameBn : d.nameEn}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="font-semibold text-slate-800 block mb-1.5">
          {lang === 'bn' ? 'লেনদেনের ধরন' : 'Deal Type'}
        </label>
        <select
          value={dealType}
          onChange={(e) => setDealType(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white outline-none focus:border-emerald-500"
        >
          <option value="">{lang === 'bn' ? 'যেকোনো' : 'Any'}</option>
          <option value="checkout">{lang === 'bn' ? 'অনলাইন চেকআউট / এসক্রো' : 'Platform Checkout / Escrow'}</option>
          <option value="direct">{lang === 'bn' ? 'ডাইরেক্ট ডিল (দেখা করে কেনা)' : 'Direct Deal'}</option>
        </select>
      </div>

      <div className="space-y-2.5 pt-1">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="rounded text-emerald-600 focus:ring-emerald-500"
          />
          <span>{t(lang, 'onlyVerified')}</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={negotiableOnly}
            onChange={(e) => setNegotiableOnly(e.target.checked)}
            className="rounded text-emerald-600 focus:ring-emerald-500"
          />
          <span>{t(lang, 'onlyNegotiable')}</span>
        </label>
      </div>

      <div className="flex gap-2 pt-2">
        <button
          onClick={() => applyFilters()}
          className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition"
        >
          {lang === 'bn' ? 'ফিল্টার প্রয়োগ' : 'Apply'}
        </button>
        <button
          onClick={resetFilters}
          className="p-2.5 border border-slate-200 hover:bg-slate-100 rounded-xl text-slate-600"
          title={t(lang, 'clearFilters')}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            placeholder={t(lang, 'searchPlaceholder')}
            className="flex-1 text-sm outline-none bg-transparent"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
          >
            <Filter className="w-3.5 h-3.5" />
            {t(lang, 'filters')}
          </button>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              applyFilters({ sort: e.target.value });
            }}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white outline-none"
          >
            <option value="relevance">{t(lang, 'sortRelevance')}</option>
            <option value="latest">{t(lang, 'sortLatest')}</option>
            <option value="price_asc">{t(lang, 'sortPriceAsc')}</option>
            <option value="price_desc">{t(lang, 'sortPriceDesc')}</option>
          </select>

          <button
            onClick={handleSaveSearch}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs sm:text-sm font-semibold hover:bg-emerald-100"
          >
            <Bookmark className="w-3.5 h-3.5" />
            {t(lang, 'saveSearch')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block bg-white border border-slate-200 rounded-2xl p-5 h-fit sticky top-20">
          <div className="flex items-center gap-2 font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100">
            <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
            <span>{t(lang, 'filters')}</span>
          </div>
          {filterSidebar}
        </aside>

        {/* Results */}
        <div className="lg:col-span-3">
          <p className="text-sm text-slate-500 mb-4">
            {lang === 'bn'
              ? `মোট ${initialListings.length}টি পণ্য পাওয়া গেছে`
              : `${initialListings.length} listings found`}
          </p>
          {initialListings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <p className="text-slate-600 font-medium">{t(lang, 'noResults')}</p>
              <button
                onClick={resetFilters}
                className="mt-4 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
              >
                {t(lang, 'clearFilters')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {initialListings.map((item) => (
                <ListingCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end lg:hidden">
          <div className="w-80 max-w-full bg-white h-full p-5 overflow-y-auto">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-900">{t(lang, 'filters')}</h3>
              <button onClick={() => setMobileOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterSidebar}
          </div>
        </div>
      )}
    </div>
  );
}
