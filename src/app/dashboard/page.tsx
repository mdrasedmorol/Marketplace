'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  CheckCircle2,
  Edit,
  Eye,
  Heart,
  Package,
  PlusCircle,
  RefreshCw,
  Sparkles,
  Store,
  Truck,
  Upload,
  Wallet,
} from 'lucide-react';
import { useMarketplace } from '@/components/MarketplaceProvider';
import { LISTING_STATUS_LABELS, ORDER_STATUS_LABELS, formatNumber, formatPrice } from '@/lib/format';

interface DashboardData {
  sellerProfile: {
    id: number;
    shopName: string;
    slug: string;
    bio: string | null;
    verificationStatus: string;
    nidNumber: string | null;
    tradeLicense: string | null;
    payoutMethod: string | null;
    payoutAccount: string | null;
    walletBalance: number;
    escrowBalance: number;
  };
  stats: {
    activeListings: number;
    totalListings: number;
    totalViews: number;
    totalFavorites: number;
    pendingOrders: number;
    walletBalance: number;
    escrowBalance: number;
  };
  listings: {
    id: number;
    title: string;
    slug: string;
    price: number;
    quantity: number;
    status: string;
    viewsCount: number;
    isFeatured: boolean;
    images: { url: string }[];
  }[];
  orders: {
    id: number;
    orderNumber: string;
    buyerName: string;
    totalAmount: number;
    paymentMethod: string;
    paymentStatus: string;
    orderStatus: string;
    items: { id: number; titleSnapshot: string; quantity: number }[];
  }[];
  transactions: {
    id: number;
    amount: number;
    type: string;
    description: string;
    createdAt: string;
  }[];
  payouts: {
    id: number;
    amount: number;
    method: string;
    accountInfo: string;
    status: string;
    createdAt: string;
  }[];
}

export default function SellerDashboardPage() {
  const { lang, user, showToast } = useMarketplace();
  const isBn = lang === 'bn';

  const [data, setData] = useState<DashboardData | null>(null);
  const [tab, setTab] = useState<'LISTINGS' | 'ORDERS' | 'WALLET' | 'SHOP' | 'CSV'>('LISTINGS');

  const [shopName, setShopName] = useState('');
  const [shopBio, setShopBio] = useState('');
  const [nidNumber, setNidNumber] = useState('');
  const [tradeLicense, setTradeLicense] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('BKASH');
  const [payoutAccount, setPayoutAccount] = useState('');

  const [payoutAmount, setPayoutAmount] = useState('');
  const [csvText, setCsvText] = useState(
    'title,categorySlug,condition,price,quantity,description\nCotton Polo T-Shirt,fashion,NEW,850,20,100% Cotton summer polo\nWireless Mouse Pro,electronics,NEW,1250,15,Silent rechargeable optical mouse'
  );

  const loadData = useCallback(async () => {
    if (!user) return;
    const res = await fetch('/api/seller/dashboard', { cache: 'no-store' });
    if (!res.ok) return;
    const d: DashboardData = await res.json();
    setData(d);
    setShopName(d.sellerProfile.shopName);
    setShopBio(d.sellerProfile.bio || '');
    setNidNumber(d.sellerProfile.nidNumber || '');
    setTradeLicense(d.sellerProfile.tradeLicense || '');
    setPayoutMethod(d.sellerProfile.payoutMethod || 'BKASH');
    setPayoutAccount(d.sellerProfile.payoutAccount || user.phone);
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const patchListing = async (id: number, body: Record<string, unknown>) => {
    const res = await fetch(`/api/listings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      showToast(isBn ? 'আপডেট হয়েছে' : 'Updated');
      loadData();
    }
  };

  const boostListing = async (listingId: number) => {
    const res = await fetch('/api/seller/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'BOOST_LISTING', listingId }),
    });
    if (res.ok) {
      showToast(isBn ? 'লিস্টিং ৭ দিনের জন্য বুস্ট হয়েছে!' : 'Listing boosted for 7 days!');
      loadData();
    }
  };

  const updateOrder = async (orderId: number, action: string) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      showToast(isBn ? 'অর্ডার আপডেট হয়েছে' : 'Order updated');
      loadData();
    }
  };

  const requestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/seller/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'REQUEST_PAYOUT',
        amount: Number(payoutAmount),
        method: payoutMethod,
        accountInfo: payoutAccount,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || 'Failed');
      return;
    }
    setPayoutAmount('');
    showToast(isBn ? 'পেআউট রিকোয়েস্ট পাঠানো হয়েছে!' : 'Payout requested!');
    loadData();
  };

  const saveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/seller/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'UPDATE_SHOP',
        shopName,
        bio: shopBio,
        nidNumber,
        tradeLicense,
        payoutMethod,
        payoutAccount,
      }),
    });
    if (res.ok) {
      showToast(isBn ? 'স্টোর ও ভেরিফিকেশন তথ্য সেভ হয়েছে' : 'Shop info saved');
      loadData();
    }
  };

  const handleBulkCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/seller/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'BULK_CSV', csv: csvText }),
    });
    const d = await res.json();
    if (res.ok) {
      showToast(
        isBn
          ? `${d.createdCount}টি পণ্য সফলভাবে আপলোড হয়েছে!`
          : `Imported ${d.createdCount} listings!`
      );
      setTab('LISTINGS');
      loadData();
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <Link href="/login" className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold">
          {isBn ? 'সেলার ড্যাশবোর্ড দেখতে লগইন করুন' : 'Login to View Seller Dashboard'}
        </Link>
      </div>
    );
  }

  if (!data) {
    return <div className="p-10 text-center text-slate-500">Loading dashboard...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">
              {isBn ? 'সেলার ড্যাশবোর্ড' : 'Seller Dashboard'}
            </h1>
            {data.sellerProfile.verificationStatus === 'VERIFIED' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                <BadgeCheck className="w-3.5 h-3.5" />
                {isBn ? 'ভেরিফাইড' : 'Verified'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {data.sellerProfile.shopName} •{' '}
            <Link href={`/shop/${data.sellerProfile.slug}`} className="text-emerald-700 hover:underline">
              /shop/{data.sellerProfile.slug}
            </Link>
          </p>
        </div>

        <Link
          href="/sell"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          {isBn ? 'নতুন বিজ্ঞাপন দিন' : 'Post New Ad'}
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { icon: Package, label: isBn ? 'সক্রিয় লিস্টিং' : 'Active Ads', val: formatNumber(data.stats.activeListings, lang) },
          { icon: Eye, label: isBn ? 'মোট ভিউ' : 'Total Views', val: formatNumber(data.stats.totalViews, lang) },
          { icon: Heart, label: isBn ? 'ফেভারিট' : 'Favorites', val: formatNumber(data.stats.totalFavorites, lang) },
          { icon: Truck, label: isBn ? 'চলমান অর্ডার' : 'Open Orders', val: formatNumber(data.stats.pendingOrders, lang) },
          { icon: Wallet, label: isBn ? 'ওয়ালেট ব্যালেন্স' : 'Wallet', val: formatPrice(data.stats.walletBalance, lang) },
          { icon: Sparkles, label: isBn ? 'এসক্রো হোল্ড' : 'In Escrow', val: formatPrice(data.stats.escrowBalance, lang) },
        ].map((s, idx) => (
          <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-4">
            <s.icon className="w-4 h-4 text-emerald-600 mb-2" />
            <p className="text-xs text-slate-500">{s.label}</p>
            <p className="text-lg font-extrabold text-slate-900 mt-0.5">{s.val}</p>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'LISTINGS', label: isBn ? 'আমার লিস্টিং' : 'My Listings' },
          { id: 'ORDERS', label: isBn ? 'বিক্রয় অর্ডার' : 'Incoming Orders' },
          { id: 'WALLET', label: isBn ? 'আয় ও পেআউট' : 'Wallet & Payouts' },
          { id: 'SHOP', label: isBn ? 'স্টোর ও ভেরিফিকেশন' : 'Shop & Verification' },
          { id: 'CSV', label: isBn ? 'বাল্ক CSV আপলোড' : 'Bulk CSV Upload' },
        ].map((tItem) => (
          <button
            key={tItem.id}
            onClick={() => setTab(tItem.id as typeof tab)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              tab === tItem.id
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tItem.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'LISTINGS' && (
        <div className="space-y-3">
          {data.listings.map((l) => {
            const st = LISTING_STATUS_LABELS[l.status] || LISTING_STATUS_LABELS.ACTIVE;
            return (
              <div
                key={l.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={l.images[0]?.url || '/demo/iphone14-1.svg'}
                    alt=""
                    className="w-16 h-14 rounded-xl object-cover shrink-0 bg-slate-100"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/listing/${l.slug}`}
                        className="font-bold text-sm text-slate-900 hover:text-emerald-700 truncate max-w-md"
                      >
                        {l.title}
                      </Link>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${st.color}`}>
                        {isBn ? st.bn : st.en}
                      </span>
                      {l.isFeatured && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {formatPrice(l.price, lang)} • {isBn ? 'স্টক' : 'Qty'}: {l.quantity} •{' '}
                      {l.viewsCount} {isBn ? 'ভিউ' : 'views'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link
                    href={`/sell/${l.id}/edit`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    {isBn ? 'এডিট' : 'Edit'}
                  </Link>
                  {l.status === 'ACTIVE' && (
                    <button
                      onClick={() => patchListing(l.id, { status: 'SOLD' })}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-indigo-200 text-indigo-700 hover:bg-indigo-50 text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isBn ? 'সোল্ড মার্ক' : 'Mark Sold'}
                    </button>
                  )}
                  <button
                    onClick={() => patchListing(l.id, { renew: true })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {isBn ? 'রিনিউ' : 'Renew'}
                  </button>
                  {!l.isFeatured && l.status === 'ACTIVE' && (
                    <button
                      onClick={() => boostListing(l.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isBn ? 'বুস্ট (৳৩৫০)' : 'Boost (৳350)'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'ORDERS' && (
        <div className="space-y-3">
          {data.orders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
              {isBn ? 'কোনো অর্ডার আসেনি।' : 'No incoming orders yet.'}
            </div>
          ) : (
            data.orders.map((o) => {
              const st = ORDER_STATUS_LABELS[o.orderStatus] || ORDER_STATUS_LABELS.PENDING;
              return (
                <div
                  key={o.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">#{o.orderNumber}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${st.color}`}>
                        {isBn ? st.bn : st.en}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {isBn ? 'ক্রেতা:' : 'Buyer:'} {o.buyerName} •{' '}
                      {formatPrice(o.totalAmount, lang)} ({o.paymentMethod})
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {o.items.map((i) => `${i.titleSnapshot} × ${i.quantity}`).join(', ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {o.orderStatus === 'PENDING' && (
                      <button
                        onClick={() => updateOrder(o.id, 'CONFIRM')}
                        className="px-3.5 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold"
                      >
                        {isBn ? 'কনফার্ম করুন' : 'Confirm'}
                      </button>
                    )}
                    {o.orderStatus === 'CONFIRMED' && (
                      <button
                        onClick={() => updateOrder(o.id, 'SHIP')}
                        className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                      >
                        {isBn ? 'শিপ করুন' : 'Mark Shipped'}
                      </button>
                    )}
                    {o.orderStatus === 'SHIPPED' && (
                      <button
                        onClick={() => updateOrder(o.id, 'DELIVER')}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                      >
                        {isBn ? 'ডেলিভারি হয়েছে' : 'Mark Delivered'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'WALLET' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={requestPayout}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 h-fit"
          >
            <h2 className="font-bold text-lg">
              {isBn ? 'পেআউট রিকোয়েস্ট করুন' : 'Request Payout'}
            </h2>
            <p className="text-xs text-slate-500">
              {isBn ? 'উত্তোলনযোগ্য ব্যালেন্স:' : 'Available Balance:'}{' '}
              <strong className="text-emerald-700">
                {formatPrice(data.stats.walletBalance, lang)}
              </strong>
            </p>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={payoutMethod}
                onChange={(e) => setPayoutMethod(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="BKASH">bKash</option>
                <option value="NAGAD">Nagad</option>
                <option value="BANK">Bank Transfer</option>
              </select>
              <input
                required
                placeholder={isBn ? 'অ্যাকাউন্ট নম্বর' : 'Account No.'}
                value={payoutAccount}
                onChange={(e) => setPayoutAccount(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <input
              type="number"
              required
              min={100}
              max={Math.max(100, data.stats.walletBalance)}
              placeholder={isBn ? 'টাকার পরিমাণ (সর্বনিম্ন ৳১০০)' : 'Amount (min ৳100)'}
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
            />
            <button
              type="submit"
              disabled={data.stats.walletBalance < 100}
              className="w-full py-2.5 rounded-xl bg-emerald-600 disabled:opacity-50 text-white text-sm font-bold"
            >
              {isBn ? 'পেআউট রিকোয়েস্ট পাঠান' : 'Submit Payout Request'}
            </button>

            {data.payouts.length > 0 && (
              <div className="pt-3 border-t space-y-2">
                <h3 className="text-xs font-bold text-slate-700">
                  {isBn ? 'পূর্বের পেআউট' : 'Recent Payouts'}
                </h3>
                {data.payouts.map((p) => (
                  <div key={p.id} className="flex justify-between text-xs bg-slate-50 p-2 rounded-lg">
                    <span>{p.method} ({p.accountInfo})</span>
                    <span className="font-bold">
                      {formatPrice(p.amount, lang)} • {p.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-lg">
              {isBn ? 'লেনদেনের ইতিহাস' : 'Wallet Transactions'}
            </h2>
            {data.transactions.length === 0 ? (
              <p className="text-sm text-slate-500">No transactions yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.transactions.map((tx) => (
                  <div key={tx.id} className="py-2.5 flex justify-between items-center text-sm">
                    <div>
                      <p className="font-medium text-slate-800">{tx.description}</p>
                      <p className="text-xs text-slate-400">{tx.type}</p>
                    </div>
                    <span
                      className={`font-bold ${
                        tx.amount >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {tx.amount >= 0 ? '+' : ''}
                      {formatPrice(tx.amount, lang)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'SHOP' && (
        <form
          onSubmit={saveShop}
          className="bg-white border border-slate-200 rounded-2xl p-6 max-w-2xl space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <Store className="w-5 h-5 text-emerald-600" />
              {isBn ? 'স্টোর পেজ ও ভেরিফিকেশন' : 'Storefront & Seller Verification'}
            </h2>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100">
              Status: {data.sellerProfile.verificationStatus}
            </span>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              {isBn ? 'দোকান / বিক্রেতার নাম' : 'Shop Name'}
            </label>
            <input
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              {isBn ? 'দোকানের বিবরণ' : 'Shop Bio'}
            </label>
            <textarea
              rows={2}
              value={shopBio}
              onChange={(e) => setShopBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                {isBn ? 'NID নম্বর (ভেরিফাইড ব্যাজের জন্য)' : 'NID Number (for Verified Badge)'}
              </label>
              <input
                value={nidNumber}
                onChange={(e) => setNidNumber(e.target.value)}
                placeholder="199XXXXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                {isBn ? 'ট্রেড লাইসেন্স (ঐচ্ছিক)' : 'Trade License (optional)'}
              </label>
              <input
                value={tradeLicense}
                onChange={(e) => setTradeLicense(e.target.value)}
                placeholder="TRAD/DSCC/..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold"
          >
            {isBn ? 'সেভ ও ভেরিফিকেশনের জন্য পাঠান' : 'Save & Submit Verification'}
          </button>
        </form>
      )}

      {tab === 'CSV' && (
        <form
          onSubmit={handleBulkCsv}
          className="bg-white border border-slate-200 rounded-2xl p-6 max-w-3xl space-y-4"
        >
          <h2 className="font-bold text-lg flex items-center gap-2">
            <Upload className="w-5 h-5 text-emerald-600" />
            {isBn ? 'বাল্ক CSV প্রোডাক্ট আপলোড (দোকানদারদের জন্য)' : 'Bulk CSV Upload (For Shopkeepers)'}
          </h2>
          <p className="text-xs text-slate-500">
            Format: <code>title,categorySlug,condition,price,quantity,description</code>
          </p>
          <textarea
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-slate-200 font-mono text-xs"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold"
          >
            {isBn ? 'CSV ইম্পোর্ট করুন' : 'Import CSV Listings'}
          </button>
        </form>
      )}
    </div>
  );
}
