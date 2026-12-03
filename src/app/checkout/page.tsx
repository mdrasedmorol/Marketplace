'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CreditCard, Lock, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { useMarketplace } from '@/components/MarketplaceProvider';
import { formatPrice } from '@/lib/format';
import { BD_LOCATIONS, getDeliveryCharge } from '@/lib/locations';

interface CartItem {
  id: number;
  title: string;
  price: number;
  quantity: number;
  sellerId: number;
  sellerName: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { lang, user, refreshSession, showToast } = useMarketplace();
  const isBn = lang === 'bn';

  const [items, setItems] = useState<CartItem[]>([]);
  const [recipientName, setRecipientName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [division, setDivision] = useState(user?.division || 'dhaka');
  const [district, setDistrict] = useState(user?.district || 'Dhaka');
  const [area, setArea] = useState(user?.area || 'Dhanmondi');
  const [details, setDetails] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BKASH' | 'NAGAD' | 'CARD'>('BKASH');
  const [isEscrow, setIsEscrow] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setRecipientName((prev) => prev || user.name);
    setPhone((prev) => prev || user.phone);
    fetch('/api/cart')
      .then((r) => r.json())
      .then((d) => setItems(d.items || []));
    fetch('/api/addresses')
      .then((r) => r.json())
      .then((d) => {
        const def = d.addresses?.[0];
        if (def) {
          setRecipientName(def.recipientName);
          setPhone(def.phone);
          setDivision(def.division);
          setDistrict(def.district);
          setArea(def.area);
          setDetails(def.details);
        }
      });
  }, [user]);

  const sellerCount = new Set(items.map((i) => i.sellerId)).size;
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const deliveryPerSeller = getDeliveryCharge(district);
  const totalDelivery = deliveryPerSeller * Math.max(1, sellerCount);
  const grandTotal = subtotal + totalDelivery;

  const currentDiv = BD_LOCATIONS.find((d) => d.id === division) || BD_LOCATIONS[0];
  const currentDist =
    currentDiv.districts.find((d) => d.nameEn === district) || currentDiv.districts[0];

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod,
          isEscrow: paymentMethod !== 'COD' && isEscrow,
          shippingAddress: {
            recipientName,
            phone,
            division,
            district,
            area,
            details,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Checkout failed');
        return;
      }
      await refreshSession();
      showToast(isBn ? 'অর্ডার সফলভাবে সম্পন্ন হয়েছে!' : 'Order placed successfully!');
      router.push('/orders');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <button
          onClick={() => router.push('/login')}
          className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold"
        >
          {isBn ? 'চেকআউট করতে লগইন করুন' : 'Login to Checkout'}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handlePlaceOrder}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6"
    >
      <div className="lg:col-span-7 space-y-6">
        {/* Shipping Address */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-600" />
            {isBn ? 'ডেলিভারি ঠিকানা' : 'Delivery Address'}
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                {isBn ? 'প্রাপকের নাম *' : 'Recipient Name *'}
              </label>
              <input
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">
                {isBn ? 'মোবাইল নম্বর *' : 'Phone *'}
              </label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={division}
              onChange={(e) => {
                const div = BD_LOCATIONS.find((d) => d.id === e.target.value) || BD_LOCATIONS[0];
                setDivision(div.id);
                setDistrict(div.districts[0].nameEn);
                setArea(div.districts[0].areas[0].nameEn);
              }}
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {BD_LOCATIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {isBn ? d.nameBn : d.nameEn}
                </option>
              ))}
            </select>
            <select
              value={district}
              onChange={(e) => {
                const dist =
                  currentDiv.districts.find((d) => d.nameEn === e.target.value) ||
                  currentDiv.districts[0];
                setDistrict(dist.nameEn);
                setArea(dist.areas[0].nameEn);
              }}
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {currentDiv.districts.map((d) => (
                <option key={d.nameEn} value={d.nameEn}>
                  {isBn ? d.nameBn : d.nameEn}
                </option>
              ))}
            </select>
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {currentDist.areas.map((a) => (
                <option key={a.nameEn} value={a.nameEn}>
                  {isBn ? a.nameBn : a.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              {isBn ? 'বিস্তারিত ঠিকানা (বাসা/রোড) *' : 'Full Street Address *'}
            </label>
            <input
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={isBn ? 'বাসা ২৪, রোড ৯/এ, ধানমন্ডি' : 'House 24, Road 9/A'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        {/* Payment Method & Escrow */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            {isBn ? 'পেমেন্ট মাধ্যম' : 'Payment Method'}
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { id: 'BKASH', label: 'bKash', sub: 'বিকাশ পেমেন্ট' },
              { id: 'NAGAD', label: 'Nagad', sub: 'নগদ পেমেন্ট' },
              { id: 'CARD', label: 'Card / Bank', sub: 'SSLCommerz' },
              { id: 'COD', label: 'Cash on Delivery', sub: 'হাতে পেয়ে টাকা' },
            ].map((pm) => (
              <button
                key={pm.id}
                type="button"
                onClick={() => setPaymentMethod(pm.id as typeof paymentMethod)}
                className={`p-3 rounded-xl border text-left transition ${
                  paymentMethod === pm.id
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <span className="font-bold text-sm block">{pm.label}</span>
                <span className="text-[11px] text-slate-500">{pm.sub}</span>
              </button>
            ))}
          </div>

          {paymentMethod !== 'COD' && (
            <label className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isEscrow}
                onChange={(e) => setIsEscrow(e.target.checked)}
                className="mt-1 rounded text-emerald-600"
              />
              <div>
                <span className="font-bold text-sm text-emerald-900 flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  {isBn ? 'এসক্রো সুরক্ষা চালু রাখুন (সুপারিশকৃত)' : 'Enable Escrow Protection (Recommended)'}
                </span>
                <p className="text-xs text-emerald-800 mt-0.5">
                  {isBn
                    ? 'টাকা হাটবাজারের কাছে সুরক্ষিত থাকবে। আপনি পণ্য হাতে পেয়ে কনফার্ম করলে বিক্রেতা টাকা পাবেন।'
                    : 'Funds stay safely with HaatBazar until you confirm delivery.'}
                </p>
              </div>
            </label>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="lg:col-span-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 sticky top-20">
          <h2 className="font-bold text-lg text-slate-900">
            {isBn ? 'অর্ডার কনফার্মেশন' : 'Order Summary'}
          </h2>
          <div className="space-y-2 max-h-48 overflow-y-auto text-sm">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2">
                <span className="text-slate-600 truncate">
                  {item.title} × {item.quantity}
                </span>
                <span className="font-semibold shrink-0">
                  {formatPrice(item.price * item.quantity, lang)}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 pt-3 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>{isBn ? 'সাব-টোটাল' : 'Subtotal'}</span>
              <span>{formatPrice(subtotal, lang)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Truck className="w-4 h-4" />
                {isBn ? `ডেলিভারি (${sellerCount}টি প্যাকেজ)` : `Delivery (${sellerCount} pkg)`}
              </span>
              <span>{formatPrice(totalDelivery, lang)}</span>
            </div>
            <div className="flex justify-between font-extrabold text-lg text-slate-900 pt-2 border-t border-slate-100">
              <span>{isBn ? 'সর্বমোট' : 'Grand Total'}</span>
              <span className="text-emerald-700">{formatPrice(grandTotal, lang)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow transition flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            {submitting
              ? isBn
                ? 'প্রসেস হচ্ছে...'
                : 'Placing Order...'
              : isBn
              ? 'অর্ডার কনফার্ম করুন'
              : 'Place Order'}
          </button>
        </div>
      </div>
    </form>
  );
}
