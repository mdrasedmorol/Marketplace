'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Ban,
  Check,
  ImagePlus,
  MessageCircle,
  Phone,
  Send,
  ShieldAlert,
  Tag,
  X,
} from 'lucide-react';
import { useMarketplace } from '@/components/MarketplaceProvider';
import { formatPrice, formatRelativeTime } from '@/lib/format';

interface ConvSummary {
  id: number;
  listingId: number;
  buyerId: number;
  sellerId: number;
  showSellerPhone: boolean;
  blockedById: number | null;
  listing: {
    id: number;
    title: string;
    slug: string;
    price: number;
    image: string;
  } | null;
  otherUser: { id: number; name: string; phone: string | null };
  lastMessage: { body: string; createdAt: string } | null;
  unreadCount: number;
}

interface ChatMessage {
  id: number;
  senderId: number;
  body: string;
  attachmentUrl: string | null;
  createdAt: string;
  offer: {
    id: number;
    amount: number;
    counterAmount: number | null;
    status: string;
  } | null;
}

interface ActiveConvDetail {
  id: number;
  buyerId: number;
  sellerId: number;
  showSellerPhone: boolean;
  blockedById: number | null;
  listing: {
    id: number;
    title: string;
    slug: string;
    price: number;
    image: string;
  } | null;
  buyer: { id: number; name: string };
  seller: { id: number; name: string; phone: string | null };
}

function MessagesInner() {
  const searchParams = useSearchParams();
  const initialConvId = searchParams.get('c') ? Number(searchParams.get('c')) : null;

  const { lang, user, refreshSession, showToast } = useMarketplace();
  const isBn = lang === 'bn';

  const [convs, setConvs] = useState<ConvSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(initialConvId);
  const [activeConv, setActiveConv] = useState<ActiveConvDetail | null>(null);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [counterInputs, setCounterInputs] = useState<Record<number, string>>({});
  const [scamWarn, setScamWarn] = useState(false);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    const res = await fetch('/api/conversations', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const list: ConvSummary[] = data.conversations || [];
    setConvs(list);
    if (!selectedId && list.length > 0) {
      setSelectedId(list[0].id);
    }
  }, [user, selectedId]);

  const loadThread = useCallback(async (convId: number) => {
    const res = await fetch(`/api/conversations/${convId}`, { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    setActiveConv(data.conversation);
    setMsgs(data.messages || []);
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!selectedId || !user) return;
    loadThread(selectedId);
    const timer = setInterval(() => {
      loadThread(selectedId);
    }, 4000);
    return () => clearInterval(timer);
  }, [selectedId, user, loadThread]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !text.trim()) return;
    const res = await fetch(`/api/conversations/${selectedId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: text }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Error');
      return;
    }
    if (data.scamWarning) setScamWarn(true);
    setText('');
    await loadThread(selectedId);
    loadConversations();
  };

  const handleImageAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedId) return;
    const fd = new FormData();
    fd.append('file', file);
    const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
    const upData = await upRes.json();
    if (upRes.ok && upData.url) {
      await fetch(`/api/conversations/${selectedId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: isBn ? 'ছবি পাঠানো হয়েছে' : 'Sent a photo', attachmentUrl: upData.url }),
      });
      await loadThread(selectedId);
    }
  };

  const handleOfferAction = async (
    offerId: number,
    action: 'ACCEPT' | 'REJECT' | 'COUNTER'
  ) => {
    const res = await fetch('/api/offers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        offerId,
        action,
        counterAmount: action === 'COUNTER' ? Number(counterInputs[offerId]) : undefined,
      }),
    });
    if (res.ok && selectedId) {
      await loadThread(selectedId);
    }
  };

  const togglePhoneReveal = async () => {
    if (!activeConv) return;
    await fetch(`/api/conversations/${activeConv.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ showSellerPhone: !activeConv.showSellerPhone }),
    });
    loadThread(activeConv.id);
  };

  const toggleBlock = async () => {
    if (!activeConv) return;
    await fetch(`/api/conversations/${activeConv.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toggleBlock: true }),
    });
    loadThread(activeConv.id);
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <MessageCircle className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
        <h1 className="text-2xl font-bold mb-2">{isBn ? 'ইনবক্স ও চ্যাট' : 'Messages'}</h1>
        <p className="text-slate-600 mb-6">
          {isBn ? 'মেসেজ দেখতে অনুগ্রহ করে লগইন করুন।' : 'Please login to view your messages.'}
        </p>
        <Link href="/login" className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white font-bold">
          {isBn ? 'লগইন' : 'Login'}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[560px] shadow-sm">
        {/* Left: Conversation List */}
        <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 overflow-y-auto max-h-[300px] md:max-h-[650px]">
          <div className="px-4 py-3.5 border-b border-slate-200 font-bold text-slate-900">
            {isBn ? 'চ্যাট তালিকা' : 'Conversations'}
          </div>
          {convs.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 text-center">
              {isBn ? 'কোনো কথোপকথন নেই।' : 'No conversations yet.'}
            </p>
          ) : (
            convs.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left px-4 py-3 border-b border-slate-100 flex items-center gap-3 hover:bg-slate-50 transition ${
                  selectedId === c.id ? 'bg-emerald-50/70' : ''
                }`}
              >
                <img
                  src={c.listing?.image || '/demo/iphone14-1.svg'}
                  alt=""
                  className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-100"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900 truncate">
                      {c.otherUser.name}
                    </span>
                    {c.unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-emerald-700 font-medium truncate">
                    {c.listing?.title}
                  </p>
                  {c.lastMessage && (
                    <p className="text-xs text-slate-500 truncate mt-0.5">{c.lastMessage.body}</p>
                  )}
                </div>
              </button>
            ))
          )}
        </aside>

        {/* Right: Active Chat */}
        <div className="md:col-span-8 flex flex-col max-h-[650px]">
          {!activeConv ? (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-sm p-8">
              {isBn ? 'একটি চ্যাট নির্বাচন করুন' : 'Select a conversation'}
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
                <div className="flex items-center gap-3 min-w-0">
                  {activeConv.listing && (
                    <Link href={`/listing/${activeConv.listing.slug}`} className="shrink-0">
                      <img
                        src={activeConv.listing.image}
                        alt=""
                        className="w-10 h-10 rounded-xl object-cover"
                      />
                    </Link>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">
                      {user.id === activeConv.buyerId
                        ? activeConv.seller.name
                        : activeConv.buyer.name}
                    </p>
                    {activeConv.listing && (
                      <Link
                        href={`/listing/${activeConv.listing.slug}`}
                        className="text-xs text-emerald-700 hover:underline truncate block"
                      >
                        {activeConv.listing.title} • {formatPrice(activeConv.listing.price, lang)}
                      </Link>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeConv.seller.phone && user.id === activeConv.buyerId && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <Phone className="w-3.5 h-3.5" />
                      {activeConv.seller.phone}
                    </span>
                  )}
                  {user.id === activeConv.sellerId && (
                    <button
                      onClick={togglePhoneReveal}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                        activeConv.showSellerPhone
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {activeConv.showSellerPhone
                        ? isBn
                          ? 'নম্বর দেখানো হচ্ছে'
                          : 'Phone Visible'
                        : isBn
                        ? 'নম্বর দেখান'
                        : 'Show Phone'}
                    </button>
                  )}
                  <button
                    onClick={toggleBlock}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600"
                    title={isBn ? 'ব্লক/আনব্লক' : 'Block/Unblock'}
                  >
                    <Ban className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Safety Warning Banner */}
              <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-900 flex items-center gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>
                  {scamWarn
                    ? isBn
                      ? 'সতর্কতা: বাইরে অগ্রিম টাকা বা সন্দেহজনক লিংকে ক্লিক করবেন না!'
                      : 'Alert: Never pay advance off-platform or click suspicious links!'
                    : isBn
                    ? 'প্ল্যাটফর্মের বাইরে অগ্রিম টাকা পাঠাবেন না; প্রয়োজনে এসক্রো চেকআউট ব্যবহার করুন।'
                    : 'Do not send advance payments outside HaatBazar; use Escrow checkout when possible.'}
                </span>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40">
                {msgs.map((m) => {
                  const mine = m.senderId === user.id;
                  const offer = m.offer;
                  const canRespondOffer =
                    offer &&
                    ((user.id === activeConv.sellerId && offer.status === 'PENDING') ||
                      (user.id === activeConv.buyerId && offer.status === 'COUNTERED'));

                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                          mine
                            ? 'bg-emerald-600 text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                        }`}
                      >
                        {m.attachmentUrl && (
                          <img
                            src={m.attachmentUrl}
                            alt=""
                            className="max-h-48 rounded-xl mb-2 object-cover"
                          />
                        )}
                        <p>{m.body}</p>

                        {offer && (
                          <div className="mt-2 p-2.5 rounded-xl bg-slate-900/10 border border-current/15 space-y-2 text-xs">
                            <div className="flex items-center justify-between gap-2 font-bold">
                              <span className="inline-flex items-center gap-1">
                                <Tag className="w-3.5 h-3.5" />
                                {formatPrice(offer.counterAmount || offer.amount, lang)}
                              </span>
                              <span className="uppercase px-1.5 py-0.5 rounded bg-white/80 text-slate-900 text-[10px]">
                                {offer.status}
                              </span>
                            </div>

                            {canRespondOffer && (
                              <div className="space-y-1.5 pt-1">
                                <div className="flex gap-1.5">
                                  <button
                                    onClick={() => handleOfferAction(offer.id, 'ACCEPT')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-bold"
                                  >
                                    <Check className="w-3 h-3" />
                                    {isBn ? 'গ্রহণ' : 'Accept'}
                                  </button>
                                  <button
                                    onClick={() => handleOfferAction(offer.id, 'REJECT')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500 text-white font-bold"
                                  >
                                    <X className="w-3 h-3" />
                                    {isBn ? 'প্রত্যাখ্যান' : 'Reject'}
                                  </button>
                                </div>
                                <div className="flex gap-1">
                                  <input
                                    type="number"
                                    placeholder={isBn ? 'কাউন্টার দাম' : 'Counter ৳'}
                                    value={counterInputs[offer.id] || ''}
                                    onChange={(e) =>
                                      setCounterInputs((p) => ({
                                        ...p,
                                        [offer.id]: e.target.value,
                                      }))
                                    }
                                    className="w-28 px-2 py-1 rounded bg-white text-slate-900"
                                  />
                                  <button
                                    onClick={() => handleOfferAction(offer.id, 'COUNTER')}
                                    className="px-2 py-1 rounded bg-amber-400 text-slate-950 font-bold"
                                  >
                                    {isBn ? 'কাউন্টার' : 'Counter'}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 px-1">
                        {formatRelativeTime(m.createdAt, lang)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Composer */}
              {activeConv.blockedById ? (
                <div className="p-3 text-center text-xs text-rose-600 bg-rose-50 border-t">
                  {isBn ? 'এই চ্যাটটি ব্লক করা হয়েছে।' : 'This conversation is blocked.'}
                </div>
              ) : (
                <form
                  onSubmit={sendMessage}
                  className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
                >
                  <label className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer">
                    <ImagePlus className="w-5 h-5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageAttach}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={isBn ? 'আপনার মেসেজ লিখুন...' : 'Type your message...'}
                    className="flex-1 px-3.5 py-2 rounded-xl bg-slate-100 focus:bg-white border border-transparent focus:border-emerald-500 text-sm outline-none"
                  />
                  <button
                    type="submit"
                    className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading...</div>}>
      <MessagesInner />
    </Suspense>
  );
}
