'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  Flag,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  PhoneOff,
  ShieldAlert,
  ShoppingCart,
  Star,
  Store,
  Tag,
  Truck,
  Zap,
} from 'lucide-react';
import { useMarketplace } from './MarketplaceProvider';
import { ListingCard } from './ListingCard';
import { CONDITION_LABELS, formatNumber, formatPrice, formatRelativeTime } from '@/lib/format';
import { getDivisionLabel } from '@/lib/locations';
import { t } from '@/lib/i18n';
import type { HydratedListing } from '@/lib/listings-query';

export function ListingDetailClient({
  listing,
  similar,
}: {
  listing: HydratedListing;
  similar: HydratedListing[];
}) {
  const router = useRouter();
  const { lang, user, favoriteIds, toggleFavorite, addToCart, showToast } = useMarketplace();
  const isBn = lang === 'bn';

  const [activeImg, setActiveImg] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    listing.variants[0]?.id ?? null
  );
  const [qty, setQty] = useState(1);

  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerAmount, setOfferAmount] = useState(String(Math.round(listing.price * 0.9)));
  const [offerNote, setOfferNote] = useState('');
  const [submittingOffer, setSubmittingOffer] = useState(false);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Suspected scam / Fake item');
  const [reportDetails, setReportDetails] = useState('');

  const isFav = favoriteIds.includes(listing.id);
  const isOwner = user?.id === listing.sellerId;
  const activeVariant = listing.variants.find((v) => v.id === selectedVariantId) || null;
  const displayPrice = activeVariant ? activeVariant.price : listing.price;
  const maxStock = activeVariant ? activeVariant.stock : listing.quantity;
  const cond = CONDITION_LABELS[listing.condition] || CONDITION_LABELS.GOOD;
  const imgs =
    listing.images.length > 0 ? listing.images : [{ id: 0, url: '/demo/iphone14-1.svg', position: 0 }];

  const handleStartChat = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId: listing.id }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Error');
      return;
    }
    router.push(`/messages?c=${data.conversation.id}`);
  };

  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push('/login');
      return;
    }
    setSubmittingOffer(true);
    try {
      const res = await fetch('/api/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: listing.id,
          amount: Number(offerAmount),
          note: offerNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed');
        return;
      }
      setShowOfferModal(false);
      showToast(isBn ? 'অফার পাঠানো হয়েছে!' : 'Offer sent!');
      router.push(`/messages?c=${data.conversationId}`);
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleBuyNow = async () => {
    const ok = await addToCart(listing.id, selectedVariantId, qty);
    if (ok) router.push('/checkout');
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push('/login');
      return;
    }
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetType: 'LISTING',
        targetId: listing.id,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    if (res.ok) {
      setShowReportModal(false);
      showToast(isBn ? 'রিপোর্ট জমা হয়েছে। মডারেটর যাচাই করবেন।' : 'Report submitted.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-10">
      {/* Breadcrumb */}
      <nav className="text-xs sm:text-sm text-slate-500 flex items-center gap-2 flex-wrap">
        <Link href="/" className="hover:text-emerald-700">
          {isBn ? 'হোম' : 'Home'}
        </Link>
        <span>/</span>
        {listing.category && (
          <>
            <Link
              href={`/search?category=${listing.category.slug}`}
              className="hover:text-emerald-700"
            >
              {isBn ? listing.category.nameBn : listing.category.nameEn}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-slate-800 font-medium truncate max-w-xs">{listing.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Gallery + Description + Attributes */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden">
            <div className="aspect-[4/3] bg-slate-100 relative">
              <img
                src={imgs[activeImg]?.url}
                alt={listing.title}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => toggleFavorite(listing.id)}
                className={`absolute top-4 right-4 p-2.5 rounded-full shadow ${
                  isFav ? 'bg-rose-500 text-white' : 'bg-white/90 text-slate-700'
                }`}
              >
                <Heart className={`w-5 h-5 ${isFav ? 'fill-current' : ''}`} />
              </button>
            </div>
            {imgs.length > 1 && (
              <div className="p-3 flex gap-2.5 overflow-x-auto bg-slate-50 border-t border-slate-200">
                {imgs.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    onClick={() => setActiveImg(idx)}
                    className={`w-20 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                      activeImg === idx ? 'border-emerald-600' : 'border-transparent opacity-75'
                    }`}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description & Specs */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">
              {isBn ? 'পণ্যের বিবরণ' : 'Description'}
            </h2>
            <p className="text-slate-700 text-sm sm:text-base whitespace-pre-line leading-relaxed">
              {listing.description}
            </p>

            {/* Dynamic Category Attributes */}
            {Object.keys(listing.attributes || {}).length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  {isBn ? 'স্পেসিফিকেশন' : 'Specifications'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Object.entries(listing.attributes).map(([k, v]) => {
                    const schemaField = listing.category?.attributeSchema?.find(
                      (f) => f.key === k
                    );
                    const label = schemaField
                      ? isBn
                        ? schemaField.labelBn
                        : schemaField.labelEn
                      : k;
                    return (
                      <div key={k} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                        <span className="text-xs text-slate-500 block">{label}</span>
                        <span className="text-sm font-semibold text-slate-900">
                          {v} {schemaField?.unit || ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {(listing.warranty || listing.returnPolicy) && (
              <div className="pt-4 border-t border-slate-100 grid sm:grid-cols-2 gap-3 text-sm">
                {listing.warranty && (
                  <div className="flex items-start gap-2 bg-emerald-50 text-emerald-900 p-3 rounded-xl">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-semibold block text-xs">
                        {isBn ? 'ওয়ারেন্টি' : 'Warranty'}
                      </span>
                      <span>{listing.warranty}</span>
                    </div>
                  </div>
                )}
                {listing.returnPolicy && (
                  <div className="flex items-start gap-2 bg-sky-50 text-sky-900 p-3 rounded-xl">
                    <Truck className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-semibold block text-xs">
                        {isBn ? 'রিটার্ন পলিসি' : 'Return Policy'}
                      </span>
                      <span>{listing.returnPolicy}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Pricing, Dual Deal Actions, Seller Card, Safety */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${cond.color}`}>
                {isBn ? cond.bn : cond.en}
              </span>
              <span className="text-xs text-slate-500">
                {formatRelativeTime(listing.createdAt, lang)} •{' '}
                {formatNumber(listing.viewsCount, lang)} {isBn ? 'ভিউ' : 'views'}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {listing.title}
            </h1>

            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-extrabold text-emerald-700">
                {formatPrice(displayPrice, lang)}
              </span>
              {listing.originalPrice && listing.originalPrice > displayPrice && (
                <span className="text-base text-slate-400 line-through">
                  {formatPrice(listing.originalPrice, lang)}
                </span>
              )}
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                {listing.isNegotiable ? t(lang, 'negotiable') : t(lang, 'fixedPrice')}
              </span>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-600">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {listing.area}, {listing.district}, {getDivisionLabel(listing.division, lang)}
              </span>
            </div>

            {/* Variants selector */}
            {listing.variants.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <label className="text-xs font-bold text-slate-700 block mb-2">
                  {isBn ? 'ভ্যারিয়েন্ট নির্বাচন করুন:' : 'Select Variant:'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {listing.variants.map((v) => {
                    const label = Object.values(v.options).join(' / ');
                    const selected = v.id === selectedVariantId;
                    return (
                      <button
                        key={v.id}
                        disabled={v.stock === 0}
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          selected
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700'
                        } ${v.stock === 0 ? 'opacity-40 line-through' : ''}`}
                      >
                        {label} — {formatPrice(v.price, lang)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Buttons: Dual Paths (Direct Deal + Platform Checkout) */}
            {!isOwner ? (
              <div className="pt-3 space-y-3">
                {listing.allowCheckout && maxStock > 0 && listing.status === 'ACTIVE' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <label className="text-xs font-semibold text-slate-600">
                        {isBn ? 'পরিমাণ:' : 'Qty:'}
                      </label>
                      <div className="inline-flex items-center border border-slate-200 rounded-xl overflow-hidden">
                        <button
                          onClick={() => setQty(Math.max(1, qty - 1))}
                          className="px-3 py-1 hover:bg-slate-100 font-bold"
                        >
                          -
                        </button>
                        <span className="px-3 py-1 text-sm font-semibold">{qty}</span>
                        <button
                          onClick={() => setQty(Math.min(maxStock, qty + 1))}
                          className="px-3 py-1 hover:bg-slate-100 font-bold"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-xs text-slate-500">
                        ({formatNumber(maxStock, lang)} {isBn ? 'টি স্টকে' : 'in stock'})
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        onClick={() => addToCart(listing.id, selectedVariantId, qty)}
                        className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-bold text-sm transition"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {t(lang, 'addToCart')}
                      </button>
                      <button
                        onClick={handleBuyNow}
                        className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow transition"
                      >
                        <Zap className="w-4 h-4" />
                        {t(lang, 'buyNow')}
                      </button>
                    </div>
                    <p className="text-[11px] text-emerald-700 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      {isBn
                        ? 'এসক্রো সুরক্ষা সহ বিকাশ / নগদ / কার্ড অথবা ক্যাশ অন ডেলিভারি'
                        : 'Escrow protected bKash / Nagad / Card or Cash on Delivery'}
                    </p>
                  </div>
                )}

                {listing.allowDirectDeal && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                    <button
                      onClick={handleStartChat}
                      className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {t(lang, 'chatWithSeller')}
                    </button>
                    <button
                      onClick={() => setShowOfferModal(true)}
                      className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition"
                    >
                      <Tag className="w-4 h-4" />
                      {t(lang, 'makeOffer')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="pt-3">
                <Link
                  href={`/sell/${listing.id}/edit`}
                  className="block w-full text-center py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-sm"
                >
                  {isBn ? 'লিস্টিং এডিট করুন' : 'Edit Listing'}
                </Link>
              </div>
            )}
          </div>

          {/* Seller Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-slate-900">
                    {listing.seller.shopName || listing.seller.name}
                  </h3>
                  {listing.seller.verificationStatus === 'VERIFIED' && (
                    <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                  <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {listing.seller.avgRating.toFixed(1)} ({listing.seller.reviewCount})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {isBn
                      ? `~${listing.seller.responseMinutes} মি. রেসপন্স`
                      : `~${listing.seller.responseMinutes}m reply`}
                  </span>
                </div>
              </div>
              {listing.seller.shopSlug && (
                <Link
                  href={`/shop/${listing.seller.shopSlug}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold"
                >
                  <Store className="w-3.5 h-3.5" />
                  {isBn ? 'স্টোর দেখুন' : 'Visit Store'}
                </Link>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 px-3 py-2 rounded-xl">
              <PhoneOff className="w-3.5 h-3.5 shrink-0" />
              <span>{t(lang, 'phoneHidden')}</span>
            </div>
          </div>

          {/* Safety Box + Report */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>{t(lang, 'safetyTipsTitle')}</span>
            </div>
            <p className="text-xs text-amber-800 leading-relaxed">{t(lang, 'safetyTipsBody')}</p>
            <button
              onClick={() => setShowReportModal(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:underline pt-1"
            >
              <Flag className="w-3.5 h-3.5" />
              {isBn ? 'এই বিজ্ঞাপনটি রিপোর্ট করুন' : 'Report this listing'}
            </button>
          </div>
        </div>
      </div>

      {/* Similar Listings */}
      {similar.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-slate-900 mb-4">
            {isBn ? 'অনুরূপ পণ্যসমূহ' : 'Similar Listings'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {similar.map((item) => (
              <ListingCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* Offer Modal */}
      {showOfferModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSendOffer}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-slate-900">{t(lang, 'makeOffer')}</h3>
            <p className="text-xs text-slate-500">
              {isBn
                ? `বর্তমান দাম: ${formatPrice(listing.price, lang)}`
                : `Asking price: ${formatPrice(listing.price, lang)}`}
            </p>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {isBn ? 'আপনার প্রস্তাবিত দাম (৳)' : 'Your Offer Amount (৳)'}
              </label>
              <input
                type="number"
                required
                min={10}
                value={offerAmount}
                onChange={(e) => setOfferAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-emerald-500 font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {isBn ? 'বার্তা (ঐচ্ছিক)' : 'Note (optional)'}
              </label>
              <textarea
                rows={2}
                value={offerNote}
                onChange={(e) => setOfferNote(e.target.value)}
                placeholder={isBn ? 'আজই নিতে চাই...' : 'Can pick up today...'}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 outline-none focus:border-emerald-500 text-sm"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowOfferModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submittingOffer}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
              >
                {isBn ? 'অফার পাঠান' : 'Send Offer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleReport}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-slate-900">
              {isBn ? 'লিস্টিং রিপোর্ট করুন' : 'Report Listing'}
            </h3>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            >
              <option value="Suspected scam / Fake item">
                {isBn ? 'প্রতারণা / নকল পণ্য সন্দেহ' : 'Suspected scam / Fake item'}
              </option>
              <option value="Prohibited item">
                {isBn ? 'নিষিদ্ধ পণ্য' : 'Prohibited item'}
              </option>
              <option value="Duplicate / Spam">
                {isBn ? 'ডুপ্লিকেট বা স্প্যাম' : 'Duplicate / Spam'}
              </option>
              <option value="Misleading price">
                {isBn ? 'ভুল বা বিভ্রান্তিকর দাম' : 'Misleading price'}
              </option>
            </select>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder={isBn ? 'বিস্তারিত লিখুন...' : 'Provide details...'}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-bold"
              >
                {isBn ? 'রিপোর্ট পাঠান' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
