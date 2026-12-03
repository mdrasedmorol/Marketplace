'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Lock,
  Package,
  Printer,
  Star,
  Truck,
} from 'lucide-react';
import { useMarketplace } from '@/components/MarketplaceProvider';
import { ORDER_STATUS_LABELS, formatPrice } from '@/lib/format';

interface OrderItemRow {
  id: number;
  titleSnapshot: string;
  variantLabel: string | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
}

interface OrderRow {
  id: number;
  orderNumber: string;
  buyerId: number;
  sellerId: number;
  buyerName: string;
  sellerName: string;
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  isEscrow: boolean;
  orderStatus: string;
  courierName: string | null;
  trackingCode: string | null;
  shippingAddress: {
    recipientName: string;
    phone: string;
    area: string;
    district: string;
    details: string;
  };
  createdAt: string;
  items: OrderItemRow[];
  hasReviewed: boolean;
}

export default function OrdersPage() {
  const { lang, user, showToast } = useMarketplace();
  const isBn = lang === 'bn';

  const [ordersList, setOrdersList] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewOrderId, setReviewOrderId] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRow | null>(null);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch('/api/orders', { cache: 'no-store' });
      const data = await res.json();
      setOrdersList(data.orders || []);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) loadOrders();
    else setLoading(false);
  }, [user, loadOrders]);

  const updateOrder = async (orderId: number, action: string) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Error');
      return;
    }
    showToast(isBn ? 'অর্ডার আপডেট হয়েছে' : 'Order updated');
    loadOrders();
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrderId) return;
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: reviewOrderId, rating, comment }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Error');
      return;
    }
    setReviewOrderId(null);
    setComment('');
    showToast(isBn ? 'রিভিউ জমা হয়েছে! ধন্যবাদ।' : 'Review submitted!');
    loadOrders();
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <Package className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
        <h1 className="text-2xl font-bold mb-4">{isBn ? 'আমার অর্ডার' : 'My Orders'}</h1>
        <Link href="/login" className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white font-bold">
          {isBn ? 'লগইন করুন' : 'Login'}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">
        {isBn ? 'আমার অর্ডার ও ট্র্যাকিং' : 'My Orders & Tracking'}
      </h1>

      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-slate-500">Loading...</div>
      ) : ordersList.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500">
          {isBn ? 'কোনো অর্ডার পাওয়া যায়নি।' : 'No orders yet.'}
        </div>
      ) : (
        <div className="space-y-4">
          {ordersList.map((o) => {
            const st = ORDER_STATUS_LABELS[o.orderStatus] || ORDER_STATUS_LABELS.PENDING;
            const isBuyer = o.buyerId === user.id;

            return (
              <div
                key={o.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <span className="font-bold text-slate-900">#{o.orderNumber}</span>
                    <span className="text-xs text-slate-500 ml-3">
                      {isBuyer ? `${isBn ? 'বিক্রেতা' : 'Seller'}: ${o.sellerName}` : `${isBn ? 'ক্রেতা' : 'Buyer'}: ${o.buyerName}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {o.isEscrow && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                        <Lock className="w-3 h-3" />
                        {o.paymentStatus === 'ESCROW_HELD'
                          ? isBn
                            ? 'এসক্রো হোল্ড'
                            : 'Escrow Held'
                          : isBn
                          ? 'এসক্রো সম্পন্ন'
                          : 'Escrow Settled'}
                      </span>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${st.color}`}>
                      {isBn ? st.bn : st.en}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {o.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 text-sm">
                      <img
                        src={item.imageUrl || '/demo/iphone14-1.svg'}
                        alt=""
                        className="w-12 h-10 rounded-lg object-cover bg-slate-100"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800 truncate">{item.titleSnapshot}</p>
                        <p className="text-xs text-slate-500">
                          {item.variantLabel ? `${item.variantLabel} • ` : ''}
                          {formatPrice(item.unitPrice, lang)} × {item.quantity}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {o.trackingCode && (
                  <div className="text-xs bg-sky-50 text-sky-900 px-3 py-2 rounded-xl flex items-center gap-2">
                    <Truck className="w-4 h-4 text-sky-600" />
                    <span>
                      {o.courierName} — Tracking: <strong>{o.trackingCode}</strong>
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-sm">
                  <div>
                    <span className="text-slate-500">{isBn ? 'মোট:' : 'Total:'}</span>{' '}
                    <strong className="text-emerald-700">{formatPrice(o.totalAmount, lang)}</strong>{' '}
                    <span className="text-xs text-slate-400">({o.paymentMethod})</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setInvoiceOrder(o)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      {isBn ? 'ইনভয়েস' : 'Invoice'}
                    </button>

                    {isBuyer && ['DELIVERED', 'SHIPPED'].includes(o.orderStatus) && (
                      <button
                        onClick={() => updateOrder(o.id, 'COMPLETE')}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isBn ? 'পণ্য বুঝে পেয়েছি (কনফার্ম)' : 'Confirm Receipt & Release'}
                      </button>
                    )}

                    {isBuyer && ['PENDING', 'CONFIRMED'].includes(o.orderStatus) && (
                      <button
                        onClick={() => updateOrder(o.id, 'CANCEL')}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                      >
                        {isBn ? 'বাতিল করুন' : 'Cancel'}
                      </button>
                    )}

                    {o.orderStatus === 'COMPLETED' && !o.hasReviewed && (
                      <button
                        onClick={() => setReviewOrderId(o.id)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
                      >
                        <Star className="w-3.5 h-3.5" />
                        {isBn ? 'রিভিউ দিন' : 'Leave Review'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {reviewOrderId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={submitReview}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-bold">{isBn ? 'অর্ডার রিভিউ দিন' : 'Rate & Review'}</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={`p-2 rounded-xl border ${
                    rating >= n ? 'bg-amber-50 border-amber-400 text-amber-500' : 'text-slate-300'
                  }`}
                >
                  <Star className={`w-6 h-6 ${rating >= n ? 'fill-current' : ''}`} />
                </button>
              ))}
            </div>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={isBn ? 'আপনার অভিজ্ঞতা লিখুন...' : 'Share your experience...'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewOrderId(null)}
                className="px-4 py-2 rounded-xl border text-sm font-semibold"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold"
              >
                {isBn ? 'জমা দিন' : 'Submit'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <h3 className="text-lg font-bold">HaatBazar Invoice</h3>
                <p className="text-xs text-slate-500">Order #{invoiceOrder.orderNumber}</p>
              </div>
              <button
                onClick={() => window.print()}
                className="no-print px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Print
              </button>
            </div>
            <div className="text-xs space-y-1 text-slate-600">
              <p><strong>Buyer:</strong> {invoiceOrder.shippingAddress.recipientName} ({invoiceOrder.shippingAddress.phone})</p>
              <p><strong>Address:</strong> {invoiceOrder.shippingAddress.details}, {invoiceOrder.shippingAddress.area}, {invoiceOrder.shippingAddress.district}</p>
              <p><strong>Seller:</strong> {invoiceOrder.sellerName}</p>
              <p><strong>Payment:</strong> {invoiceOrder.paymentMethod} ({invoiceOrder.paymentStatus})</p>
            </div>
            <div className="border-t border-b py-3 space-y-1.5 text-sm">
              {invoiceOrder.items.map((it) => (
                <div key={it.id} className="flex justify-between">
                  <span>{it.titleSnapshot} × {it.quantity}</span>
                  <span>{formatPrice(it.unitPrice * it.quantity, lang)}</span>
                </div>
              ))}
              <div className="flex justify-between text-slate-500">
                <span>Delivery</span>
                <span>{formatPrice(invoiceOrder.deliveryCharge, lang)}</span>
              </div>
              <div className="flex justify-between font-bold text-base pt-1">
                <span>Total</span>
                <span>{formatPrice(invoiceOrder.totalAmount, lang)}</span>
              </div>
            </div>
            <button
              onClick={() => setInvoiceOrder(null)}
              className="no-print w-full py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
