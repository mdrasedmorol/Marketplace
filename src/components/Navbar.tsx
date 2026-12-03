'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Heart,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  PlusCircle,
  Search,
  Shield,
  ShoppingBag,
  ShoppingCart,
  User,
} from 'lucide-react';
import { useMarketplace } from './MarketplaceProvider';
import { t } from '@/lib/i18n';
import { BD_LOCATIONS } from '@/lib/locations';
import { formatPrice } from '@/lib/format';

interface Suggestion {
  id: number;
  slug: string;
  title: string;
  price: number;
  image: string;
  categoryBn: string;
  categoryEn: string;
}

interface NotificationItem {
  id: number;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  link: string;
  readAt: string | null;
}

export function Navbar() {
  const router = useRouter();
  const {
    lang,
    setLang,
    location,
    setLocation,
    user,
    unreadMessages,
    unreadNotifications,
    cartCount,
    favoriteIds,
    refreshSession,
  } = useMarketplace();

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifs, setNotifs] = useState<NotificationItem[]>([]);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/listings/suggest?q=${encodeURIComponent(trimmed)}`);
        const data = await res.json();
        setSuggestions(data.suggestions || []);
        setShowSuggest(true);
      } catch {
        // ignore
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggest(false);
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (location !== 'all') params.set('division', location);
    router.push(`/search?${params.toString()}`);
  };

  const openNotifications = async () => {
    setShowNotifs(!showNotifs);
    setShowUserMenu(false);
    if (!showNotifs && user) {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      setNotifs(data.notifications || []);
      if (unreadNotifications > 0) {
        await fetch('/api/notifications', { method: 'POST' });
        refreshSession();
      }
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setShowUserMenu(false);
    await refreshSession();
    router.push('/');
    router.refresh();
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="h-16 flex items-center gap-3 justify-between">
            {/* Brand + Location */}
            <div className="flex items-center gap-3 shrink-0">
              <Link href="/" className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div className="leading-tight">
                  <span className="font-bold text-lg text-slate-900 block">
                    {t(lang, 'brandName')}
                  </span>
                  <span className="hidden lg:block text-[11px] text-slate-500">
                    HaatBazar.bd
                  </span>
                </div>
              </Link>

              <div className="hidden md:flex items-center gap-1 bg-slate-100 hover:bg-slate-200/70 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <select
                  aria-label="Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="bg-transparent outline-none cursor-pointer"
                >
                  <option value="all">{t(lang, 'allBangladesh')}</option>
                  {BD_LOCATIONS.map((div) => (
                    <option key={div.id} value={div.id}>
                      {lang === 'bn' ? div.nameBn : div.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Search Bar */}
            <div ref={searchRef} className="relative flex-1 max-w-xl">
              <form onSubmit={handleSearchSubmit} className="flex items-center">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => suggestions.length > 0 && setShowSuggest(true)}
                    placeholder={t(lang, 'searchPlaceholder')}
                    className="w-full pl-9 pr-3 py-2 bg-slate-100 focus:bg-white border border-transparent focus:border-emerald-500 rounded-l-xl text-sm outline-none transition"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-r-xl transition shrink-0"
                >
                  {t(lang, 'searchBtn')}
                </button>
              </form>

              {showSuggest && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50">
                  {suggestions.map((s) => (
                    <Link
                      key={s.id}
                      href={`/listing/${s.slug}`}
                      onClick={() => setShowSuggest(false)}
                      className="flex items-center gap-3 px-3 py-2.5 hover:bg-slate-50 border-b last:border-b-0 border-slate-100"
                    >
                      <img
                        src={s.image}
                        alt={s.title}
                        className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 truncate">{s.title}</p>
                        <p className="text-xs text-slate-500">
                          {lang === 'bn' ? s.categoryBn : s.categoryEn}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-emerald-700 shrink-0">
                        {formatPrice(s.price, lang)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
                title="Switch Language"
              >
                {lang === 'bn' ? 'EN' : 'বাংলা'}
              </button>

              <Link
                href="/wishlist"
                className="hidden sm:flex relative p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                title={t(lang, 'wishlist')}
              >
                <Heart className="w-5 h-5" />
                {favoriteIds.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-rose-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {favoriteIds.length}
                  </span>
                )}
              </Link>

              <Link
                href="/messages"
                className="hidden sm:flex relative p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                title={t(lang, 'messages')}
              >
                <MessageCircle className="w-5 h-5" />
                {unreadMessages > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-emerald-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {unreadMessages}
                  </span>
                )}
              </Link>

              <Link
                href="/cart"
                className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                title={t(lang, 'cart')}
              >
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-amber-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>

              {user && (
                <div className="relative">
                  <button
                    onClick={openNotifications}
                    className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                    title={t(lang, 'notifications')}
                  >
                    <Bell className="w-5 h-5" />
                    {unreadNotifications > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 bg-rose-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                        {unreadNotifications}
                      </span>
                    )}
                  </button>

                  {showNotifs && (
                    <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden z-50">
                      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-semibold text-sm">
                        {t(lang, 'notifications')}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                        {notifs.length === 0 ? (
                          <p className="p-4 text-xs text-slate-500 text-center">
                            {lang === 'bn' ? 'কোনো নোটিফিকেশন নেই' : 'No notifications'}
                          </p>
                        ) : (
                          notifs.map((n) => (
                            <Link
                              key={n.id}
                              href={n.link}
                              onClick={() => setShowNotifs(false)}
                              className="block px-4 py-2.5 hover:bg-slate-50"
                            >
                              <p className="text-xs font-semibold text-slate-900">
                                {lang === 'bn' ? n.titleBn : n.titleEn}
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {lang === 'bn' ? n.bodyBn : n.bodyEn}
                              </p>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <Link
                href="/sell"
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm rounded-xl shadow-sm transition"
              >
                <PlusCircle className="w-4 h-4" />
                {t(lang, 'postAd')}
              </Link>

              {user ? (
                <div className="relative">
                  <button
                    onClick={() => {
                      setShowUserMenu(!showUserMenu);
                      setShowNotifs(false);
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-sm font-medium"
                  >
                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
                      {user.name.slice(0, 1)}
                    </div>
                    <span className="hidden lg:inline max-w-[90px] truncate">{user.name}</span>
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl py-1.5 z-50 text-sm">
                      <div className="px-3.5 py-2 border-b border-slate-100">
                        <p className="font-semibold text-slate-900 truncate">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.phone}</p>
                      </div>
                      <Link
                        href="/account"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50"
                      >
                        <User className="w-4 h-4 text-slate-500" />
                        {t(lang, 'account')}
                      </Link>
                      <Link
                        href="/orders"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50"
                      >
                        <Package className="w-4 h-4 text-slate-500" />
                        {t(lang, 'orders')}
                      </Link>
                      <Link
                        href="/dashboard"
                        onClick={() => setShowUserMenu(false)}
                        className="flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50"
                      >
                        <LayoutDashboard className="w-4 h-4 text-slate-500" />
                        {t(lang, 'sellerDashboard')}
                      </Link>
                      {(user.role === 'ADMIN' || user.role === 'MODERATOR') && (
                        <Link
                          href="/admin"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-2 px-3.5 py-2 hover:bg-emerald-50 text-emerald-700 font-semibold"
                        >
                          <Shield className="w-4 h-4" />
                          {t(lang, 'adminPanel')}
                        </Link>
                      )}
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-rose-50 text-rose-600 border-t border-slate-100 mt-1"
                      >
                        <LogOut className="w-4 h-4" />
                        {t(lang, 'logout')}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-xl border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-xs sm:text-sm font-semibold transition"
                >
                  {t(lang, 'login')}
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 flex items-center justify-around py-1.5 no-print">
        <Link href="/" className="flex flex-col items-center text-[11px] text-slate-600 py-1 px-2">
          <Home className="w-5 h-5" />
          <span>{lang === 'bn' ? 'হোম' : 'Home'}</span>
        </Link>
        <Link href="/search" className="flex flex-col items-center text-[11px] text-slate-600 py-1 px-2">
          <Search className="w-5 h-5" />
          <span>{lang === 'bn' ? 'খুঁজুন' : 'Search'}</span>
        </Link>
        <Link
          href="/sell"
          className="flex flex-col items-center text-[11px] text-emerald-700 font-bold py-1 px-2"
        >
          <PlusCircle className="w-6 h-6 text-emerald-600" />
          <span>{lang === 'bn' ? 'বিক্রি' : 'Sell'}</span>
        </Link>
        <Link
          href="/messages"
          className="relative flex flex-col items-center text-[11px] text-slate-600 py-1 px-2"
        >
          <MessageCircle className="w-5 h-5" />
          {unreadMessages > 0 && (
            <span className="absolute top-0 right-1 bg-emerald-600 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
              {unreadMessages}
            </span>
          )}
          <span>{t(lang, 'messages')}</span>
        </Link>
        <Link
          href={user ? '/account' : '/login'}
          className="flex flex-col items-center text-[11px] text-slate-600 py-1 px-2"
        >
          <User className="w-5 h-5" />
          <span>{user ? (lang === 'bn' ? 'অ্যাকাউন্ট' : 'Account') : t(lang, 'login')}</span>
        </Link>
      </nav>
    </>
  );
}
