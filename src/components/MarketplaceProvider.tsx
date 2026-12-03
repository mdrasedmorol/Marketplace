'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Lang } from '@/lib/i18n';

export interface AuthUser {
  id: number;
  phone: string;
  email: string | null;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  division: string | null;
  district: string | null;
  area: string | null;
  role: string;
  status: string;
  phoneVerifiedAt: string | null;
  sellerProfile: {
    id: number;
    shopName: string;
    slug: string;
    verificationStatus: string;
    avgRating: number;
    reviewCount: number;
    walletBalance: number;
    escrowBalance: number;
  } | null;
}

interface ContextValue {
  lang: Lang;
  location: string;
  user: AuthUser | null;
  unreadMessages: number;
  unreadNotifications: number;
  cartCount: number;
  favoriteIds: number[];
  loadingAuth: boolean;
  setLang: (l: Lang) => Promise<void>;
  setLocation: (loc: string) => Promise<void>;
  refreshSession: () => Promise<void>;
  toggleFavorite: (listingId: number) => Promise<boolean>;
  addToCart: (listingId: number, variantId?: number | null, quantity?: number) => Promise<boolean>;
  toast: string | null;
  showToast: (msg: string) => void;
}

const MarketplaceContext = createContext<ContextValue | null>(null);

export function MarketplaceProvider({
  children,
  initialLang,
  initialLocation,
}: {
  children: React.ReactNode;
  initialLang: Lang;
  initialLocation: string;
}) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [location, setLocationState] = useState<string>(initialLocation);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3500);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user || null);
      setUnreadMessages(data.unreadMessages || 0);
      setUnreadNotifications(data.unreadNotifications || 0);
      setCartCount(data.cartCount || 0);
      setFavoriteIds(data.favoriteIds || []);
    } catch {
      // ignore
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const setLang = async (next: Lang) => {
    setLangState(next);
    await fetch('/api/i18n', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: next }),
    });
    router.refresh();
  };

  const setLocation = async (loc: string) => {
    setLocationState(loc);
    await fetch('/api/i18n', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ location: loc }),
    });
    router.refresh();
  };

  const toggleFavorite = async (listingId: number): Promise<boolean> => {
    if (!user) {
      showToast(lang === 'bn' ? 'উইশলিস্টে যোগ করতে লগইন করুন' : 'Please login to save favorites');
      router.push('/login');
      return false;
    }
    const res = await fetch('/api/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    setFavoriteIds((prev) =>
      data.favorited ? [...prev, listingId] : prev.filter((id) => id !== listingId)
    );
    showToast(
      data.favorited
        ? lang === 'bn'
          ? 'উইশলিস্টে যোগ হয়েছে'
          : 'Added to wishlist'
        : lang === 'bn'
        ? 'উইশলিস্ট থেকে সরানো হয়েছে'
        : 'Removed from wishlist'
    );
    return true;
  };

  const addToCart = async (
    listingId: number,
    variantId?: number | null,
    quantity = 1
  ): Promise<boolean> => {
    if (!user) {
      showToast(lang === 'bn' ? 'কার্টে যোগ করতে লগইন করুন' : 'Please login to add to cart');
      router.push('/login');
      return false;
    }
    const res = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId, variantId, quantity }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Failed');
      return false;
    }
    await refreshSession();
    showToast(lang === 'bn' ? 'কার্টে যোগ হয়েছে!' : 'Added to cart!');
    return true;
  };

  return (
    <MarketplaceContext.Provider
      value={{
        lang,
        location,
        user,
        unreadMessages,
        unreadNotifications,
        cartCount,
        favoriteIds,
        loadingAuth,
        setLang,
        setLocation,
        refreshSession,
        toggleFavorite,
        addToCart,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-sm font-medium animate-fade-in">
          {toast}
        </div>
      )}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
