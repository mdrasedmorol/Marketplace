'use client';

import Link from 'next/link';
import { ShieldCheck, ShoppingBag } from 'lucide-react';
import { useMarketplace } from './MarketplaceProvider';
import { t } from '@/lib/i18n';

export function Footer() {
  const { lang } = useMarketplace();

  return (
    <footer className="bg-slate-900 text-slate-300 mt-12 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 text-white font-bold text-lg mb-2">
            <ShoppingBag className="w-5 h-5 text-emerald-400" />
            <span>{t(lang, 'brandName')} (HaatBazar.bd)</span>
          </div>
          <p className="text-sm text-slate-400 max-w-md">{t(lang, 'footerAbout')}</p>
          <div className="mt-4 inline-flex items-center gap-2 text-xs bg-slate-800 text-emerald-300 px-3 py-1.5 rounded-lg">
            <ShieldCheck className="w-4 h-4" />
            <span>{lang === 'bn' ? 'এসক্রো ও ভেরিফাইড সেলার সুরক্ষিত' : 'Escrow & Verified Seller Protected'}</span>
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">
            {lang === 'bn' ? 'মার্কেটপ্লেস' : 'Marketplace'}
          </h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link href="/search" className="hover:text-white">{t(lang, 'browseAll')}</Link></li>
            <li><Link href="/sell" className="hover:text-white">{t(lang, 'postAd')}</Link></li>
            <li><Link href="/dashboard" className="hover:text-white">{t(lang, 'sellerDashboard')}</Link></li>
            <li><Link href="/orders" className="hover:text-white">{t(lang, 'orders')}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">
            {lang === 'bn' ? 'সাহায্য ও নীতিমালা' : 'Trust & Policies'}
          </h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link href="/safety" className="hover:text-white">{t(lang, 'safetyCenter')}</Link></li>
            <li><Link href="/terms" className="hover:text-white">{t(lang, 'terms')}</Link></li>
            <li><Link href="/privacy" className="hover:text-white">{t(lang, 'privacy')}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} HaatBazar Bangladesh • Next.js + PostgreSQL
      </div>
    </footer>
  );
}
