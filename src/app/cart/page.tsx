'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShoppingCart, Trash2 } from 'lucide-react';
import { useMarketplace } from '@/components/MarketplaceProvider';
import { formatPrice } from '@/lib/format';

interface CartItem {
  id: number;
  listingId: number;
  slug: string;
  title: string;
  price: number;
  maxStock: number;
  quantity: number;
  variantLabel: string | null;
  image: string;
  sellerId: number;
  sellerName: string;
}

export default function CartPage() {
  const { lang, user, refreshSession } = useMarketplace();
  const isBn = lang === 'bn';

  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/cart', { cache: 'no-store' });
      const data = await res.json();
      setItems(data.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadCart();
    else setLoading(false);
  }, [user, loadCart]);

  const updateQty = async (cartItemId: number, quantity: number) => {
    await fetch('/api/cart', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cartItemId, quantity }),
    });
    await loadCart();
    refreshSession();
  };

  const removeItem = async (id: number) => {
    await fetch(`/api/cart?id=${id}`, { method: 'DELETE' });
    await loadCart();
    refreshSession();
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <ShoppingCart className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
        <h1 className="text-2xl font-bold mb-2">{isBn ? 'শপিং কার্ট' : 'Shopping Cart'}</h1>
        <p className="text-slate-600 mb-6">
          {isBn ? 'কার্ট দেখতে লগইন করুন।' : 'Please login to view your cart.'}
        </p>
        <Link href="/login" className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white font-bold">
          {isBn ? 'লগইন' : 'Login'}
        </Link>
      </div>
    );
  }

  // Group by seller
  const bySeller = new Map<number, { sellerName: string; items: CartItem[] }>();
  for (const item of items) {
    const group = bySeller.get(item.sellerId) || { sellerName: item.sellerName, items: [] };
    group.items.push(item);
    bySeller.set(item.sellerId, group);
  }

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">
        {isBn ? 'আপনার শপিং কার্ট' : 'Your Shopping Cart'}
      </h1>

      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-slate-500">Loading...</div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-4">
          <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-slate-600">
            {isBn ? 'আপনার কার্টে এখনো কোনো পণ্য নেই।' : 'Your cart is empty.'}
          </p>
          <Link
            href="/search"
            className="inline-block px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm"
          >
            {isBn ? 'পণ্য খুঁজুন' : 'Browse Products'}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            {Array.from(bySeller.entries()).map(([sellerId, group]) => (
              <div
                key={sellerId}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                  {isBn ? 'বিক্রেতা:' : 'Seller:'} {group.sellerName}
                </div>
                <div className="divide-y divide-slate-100">
                  {group.items.map((item) => (
                    <div key={item.id} className="p-4 flex items-center gap-4">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-20 h-16 rounded-xl object-cover bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/listing/${item.slug}`}
                          className="font-semibold text-sm text-slate-900 hover:text-emerald-700 line-clamp-1"
                        >
                          {item.title}
                        </Link>
                        {item.variantLabel && (
                          <p className="text-xs text-slate-500 mt-0.5">{item.variantLabel}</p>
                        )}
                        <p className="text-sm font-bold text-emerald-700 mt-1">
                          {formatPrice(item.price, lang)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center border border-slate-200 rounded-lg">
                          <button
                            onClick={() => updateQty(item.id, Math.max(1, item.quantity - 1))}
                            className="px-2.5 py-1 text-sm font-bold hover:bg-slate-100"
                          >
                            -
                          </button>
                          <span className="px-2.5 text-sm font-semibold">{item.quantity}</span>
                          <button
                            onClick={() =>
                              updateQty(item.id, Math.min(item.maxStock, item.quantity + 1))
                            }
                            className="px-2.5 py-1 text-sm font-bold hover:bg-slate-100"
                          >
                            +
                          </button>
                        </div>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 sticky top-20">
              <h2 className="font-bold text-lg text-slate-900">
                {isBn ? 'অর্ডার সারাংশ' : 'Order Summary'}
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>{isBn ? 'মোট পণ্যের দাম' : 'Subtotal'}</span>
                  <span className="font-semibold">{formatPrice(subtotal, lang)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{isBn ? 'সাব-অর্ডার সংখ্যা' : 'Seller Packages'}</span>
                  <span>{bySeller.size}</span>
                </div>
                <p className="text-xs text-slate-500 pt-1">
                  {isBn
                    ? 'ডেলিভারি চার্জ চেকআউট ধাপে জেলা অনুযায়ী যোগ হবে (ঢাকা ৳৭০, বাইরে ৳১৩০)।'
                    : 'Delivery charge calculated at checkout (৳70 Dhaka, ৳130 outside).'}
                </p>
              </div>
              <Link
                href="/checkout"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow transition"
              >
                {isBn ? 'চেকআউটে যান' : 'Proceed to Checkout'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
