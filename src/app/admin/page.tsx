'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BarChart3,
  Check,
  DollarSign,
  FileText,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useMarketplace } from '@/components/MarketplaceProvider';
import { formatNumber, formatPrice } from '@/lib/format';

interface AdminPayload {
  analytics: {
    totalUsers: number;
    activeListings: number;
    pendingListings: number;
    totalOrders: number;
    openReports: number;
    gmv: number;
    commissionRevenue: number;
    promoRevenue: number;
  };
  pendingListings: {
    id: number;
    title: string;
    slug: string;
    price: number;
    flaggedKeywords: string[];
    seller: { name: string };
  }[];
  users: {
    id: number;
    name: string;
    phone: string;
    role: string;
    status: string;
    sellerProfile: {
      id: number;
      shopName: string;
      verificationStatus: string;
      nidNumber: string | null;
      tradeLicense: string | null;
    } | null;
  }[];
  reports: {
    id: number;
    targetType: string;
    targetId: number;
    reason: string;
    details: string | null;
    status: string;
  }[];
  payouts: {
    id: number;
    sellerId: number;
    amount: number;
    method: string;
    accountInfo: string;
    status: string;
  }[];
  categories: {
    id: number;
    nameBn: string;
    nameEn: string;
    commissionRate: number;
  }[];
  settings: Record<string, unknown>;
  auditLogs: {
    id: number;
    actorId: number | null;
    action: string;
    entityType: string;
    entityId: number | null;
    createdAt: string;
  }[];
}

export default function AdminPanelPage() {
  const { lang, user, showToast } = useMarketplace();
  const isBn = lang === 'bn';

  const [data, setData] = useState<AdminPayload | null>(null);
  const [tab, setTab] = useState<'QUEUE' | 'USERS' | 'REPORTS' | 'PAYOUTS' | 'SETTINGS' | 'LOGS'>('QUEUE');
  const [rejectReason, setRejectReason] = useState<Record<number, string>>({});
  const [keywordsInput, setKeywordsInput] = useState('');

  const loadAdmin = useCallback(async () => {
    const res = await fetch('/api/admin', { cache: 'no-store' });
    if (!res.ok) return;
    const d: AdminPayload = await res.json();
    setData(d);
    if (Array.isArray(d.settings.prohibited_keywords)) {
      setKeywordsInput((d.settings.prohibited_keywords as string[]).join(', '));
    }
  }, []);

  useEffect(() => {
    if (user && (user.role === 'ADMIN' || user.role === 'MODERATOR')) {
      loadAdmin();
    }
  }, [user, loadAdmin]);

  const adminAction = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || 'Action failed');
      return;
    }
    showToast(isBn ? 'সম্পন্ন হয়েছে' : 'Action completed');
    loadAdmin();
  };

  if (!user || (user.role !== 'ADMIN' && user.role !== 'MODERATOR')) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <Shield className="w-12 h-12 text-rose-500 mx-auto" />
        <h1 className="text-xl font-bold">
          {isBn ? 'শুধুমাত্র অ্যাডমিন ও মডারেটর প্রবেশযোগ্য' : 'Admin & Moderator Access Only'}
        </h1>
        <p className="text-sm text-slate-500">
          {isBn
            ? 'লগইন পেজে গিয়ে অ্যাডমিন (01711000005) বা মডারেটর (01711000004) ডেমো অ্যাকাউন্ট দিয়ে লগইন করুন।'
            : 'Use Demo Admin (01711000005) or Moderator (01711000004) on Login page.'}
        </p>
        <Link href="/login" className="inline-block px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm">
          {isBn ? 'লগইন পেজ' : 'Go to Login'}
        </Link>
      </div>
    );
  }

  if (!data) return <div className="p-10 text-center text-slate-500">Loading admin panel...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-6 h-6 text-emerald-600" />
            {isBn ? 'অ্যাডমিন ও মডারেশন প্যানেল' : 'Admin & Moderation Panel'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Role: {user.role}</p>
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: BarChart3, label: 'GMV', val: formatPrice(data.analytics.gmv, lang) },
          { icon: DollarSign, label: isBn ? 'কমিশন আয়' : 'Commission Rev', val: formatPrice(data.analytics.commissionRevenue, lang) },
          { icon: DollarSign, label: isBn ? 'প্রোমোশন আয়' : 'Promo Rev', val: formatPrice(data.analytics.promoRevenue, lang) },
          { icon: Users, label: isBn ? 'মোট ইউজার' : 'Total Users', val: formatNumber(data.analytics.totalUsers, lang) },
          { icon: Check, label: isBn ? 'সক্রিয় লিস্টিং' : 'Active Ads', val: formatNumber(data.analytics.activeListings, lang) },
          { icon: AlertTriangle, label: isBn ? 'রিভিউ পেন্ডিং' : 'Pending Queue', val: formatNumber(data.analytics.pendingListings, lang) },
          { icon: FileText, label: isBn ? 'ওপেন রিপোর্ট' : 'Open Reports', val: formatNumber(data.analytics.openReports, lang) },
          { icon: BarChart3, label: isBn ? 'মোট অর্ডার' : 'Total Orders', val: formatNumber(data.analytics.totalOrders, lang) },
        ].map((c, idx) => (
          <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-4">
            <c.icon className="w-4 h-4 text-emerald-600 mb-1.5" />
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className="text-lg font-extrabold text-slate-900">{c.val}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'QUEUE', label: `${isBn ? 'লিস্টিং কিউ' : 'Listing Queue'} (${data.pendingListings.length})` },
          { id: 'USERS', label: isBn ? 'ইউজার ও ভেরিফিকেশন' : 'Users & Verification' },
          { id: 'REPORTS', label: `${isBn ? 'রিপোর্ট ও বিরোধ' : 'Reports'} (${data.analytics.openReports})` },
          { id: 'PAYOUTS', label: isBn ? 'পেআউট অনুমোদন' : 'Payouts' },
          { id: 'SETTINGS', label: isBn ? 'ক্যাটাগরি ও সেটিংস' : 'Categories & Settings' },
          { id: 'LOGS', label: isBn ? 'অডিট লগ' : 'Audit Logs' },
        ].map((tItem) => (
          <button
            key={tItem.id}
            onClick={() => setTab(tItem.id as typeof tab)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold ${
              tab === tItem.id
                ? 'bg-emerald-600 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tItem.label}
          </button>
        ))}
      </div>

      {tab === 'QUEUE' && (
        <div className="space-y-3">
          {data.pendingListings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
              {isBn ? 'কোনো পেন্ডিং লিস্টিং নেই।' : 'Moderation queue is empty!'}
            </div>
          ) : (
            data.pendingListings.map((l) => (
              <div
                key={l.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <Link href={`/listing/${l.slug}`} className="font-bold text-slate-900 hover:text-emerald-700">
                    {l.title}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {l.seller.name} • {formatPrice(l.price, lang)}
                  </p>
                  {l.flaggedKeywords.length > 0 && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[11px] font-bold">
                      Flagged: {l.flaggedKeywords.join(', ')}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    placeholder={isBn ? 'রিজেক্ট কারণ' : 'Reject reason'}
                    value={rejectReason[l.id] || ''}
                    onChange={(e) => setRejectReason((p) => ({ ...p, [l.id]: e.target.value }))}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs"
                  />
                  <button
                    onClick={() =>
                      adminAction({ action: 'MODERATE_LISTING', listingId: l.id, decision: 'APPROVE' })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {isBn ? 'অ্যাপ্রুভ' : 'Approve'}
                  </button>
                  <button
                    onClick={() =>
                      adminAction({
                        action: 'MODERATE_LISTING',
                        listingId: l.id,
                        decision: 'REJECT',
                        reason: rejectReason[l.id] || 'Policy violation',
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
                  >
                    <X className="w-3.5 h-3.5" />
                    {isBn ? 'রিজেক্ট' : 'Reject'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'USERS' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b">
              <tr>
                <th className="p-3.5">User</th>
                <th className="p-3.5">Role / Status</th>
                <th className="p-3.5">Seller Verification</th>
                <th className="p-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3.5">
                    <p className="font-semibold">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.phone}</p>
                  </td>
                  <td className="p-3.5 text-xs">
                    <span className="font-bold">{u.role}</span> • {u.status}
                  </td>
                  <td className="p-3.5 text-xs">
                    {u.sellerProfile ? (
                      <div>
                        <p className="font-semibold">{u.sellerProfile.shopName}</p>
                        <p className="text-slate-500">
                          {u.sellerProfile.verificationStatus}
                          {u.sellerProfile.nidNumber ? ` • NID: ${u.sellerProfile.nidNumber}` : ''}
                        </p>
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {u.sellerProfile && u.sellerProfile.verificationStatus !== 'VERIFIED' && (
                        <button
                          onClick={() =>
                            adminAction({
                              action: 'VERIFY_SELLER',
                              sellerProfileId: u.sellerProfile!.id,
                              decision: 'APPROVE',
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                        >
                          Verify Seller
                        </button>
                      )}
                      {u.status === 'ACTIVE' ? (
                        <button
                          onClick={() =>
                            adminAction({ action: 'USER_STATUS', userId: u.id, status: 'SUSPENDED' })
                          }
                          className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          onClick={() =>
                            adminAction({ action: 'USER_STATUS', userId: u.id, status: 'ACTIVE' })
                          }
                          className="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-xs font-semibold"
                        >
                          Activate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'REPORTS' && (
        <div className="space-y-3">
          {data.reports.map((r) => (
            <div
              key={r.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="font-bold text-sm">
                  [{r.targetType} #{r.targetId}] — {r.reason}
                </p>
                {r.details && <p className="text-xs text-slate-600 mt-1">{r.details}</p>}
                <span className="text-[11px] font-bold text-slate-500">Status: {r.status}</span>
              </div>
              {r.status === 'OPEN' && (
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      adminAction({
                        action: 'RESOLVE_REPORT',
                        reportId: r.id,
                        decision: 'RESOLVE',
                        note: 'Reviewed and resolved',
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    Resolve
                  </button>
                  <button
                    onClick={() =>
                      adminAction({
                        action: 'RESOLVE_REPORT',
                        reportId: r.id,
                        decision: 'DISMISS',
                        note: 'Dismissed',
                      })
                    }
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'PAYOUTS' && (
        <div className="space-y-3">
          {data.payouts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
              No payout requests.
            </div>
          ) : (
            data.payouts.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-sm">
                    Payout #{p.id} — {formatPrice(p.amount, lang)} ({p.method})
                  </p>
                  <p className="text-xs text-slate-500">
                    Account: {p.accountInfo} • Status: {p.status}
                  </p>
                </div>
                {p.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        adminAction({ action: 'PROCESS_PAYOUT', payoutId: p.id, decision: 'PAID' })
                      }
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      Mark Paid
                    </button>
                    <button
                      onClick={() =>
                        adminAction({ action: 'PROCESS_PAYOUT', payoutId: p.id, decision: 'REJECTED' })
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'SETTINGS' && (
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Settings className="w-4 h-4 text-emerald-600" />
              {isBn ? 'ক্যাটাগরি কমিশন রেট (%)' : 'Category Commission Rates (%)'}
            </h2>
            {data.categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 text-sm">
                <span>{isBn ? c.nameBn : c.nameEn}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.5"
                    defaultValue={c.commissionRate}
                    id={`comm-${c.id}`}
                    className="w-20 px-2 py-1 rounded-lg border border-slate-200 text-right"
                  />
                  <button
                    onClick={() => {
                      const el = document.getElementById(`comm-${c.id}`) as HTMLInputElement;
                      adminAction({
                        action: 'UPDATE_CATEGORY_COMMISSION',
                        categoryId: c.id,
                        commissionRate: Number(el.value),
                      });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                  >
                    Save
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-base">
              {isBn ? 'নিষিদ্ধ পণ্যের কিওয়ার্ড ফিল্টার' : 'Prohibited Keywords Filter'}
            </h2>
            <textarea
              rows={4}
              value={keywordsInput}
              onChange={(e) => setKeywordsInput(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-xs"
            />
            <button
              onClick={() =>
                adminAction({
                  action: 'UPDATE_SETTINGS',
                  settings: {
                    prohibited_keywords: keywordsInput
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  },
                })
              }
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              {isBn ? 'সেটিংস সেভ করুন' : 'Save Settings'}
            </button>
          </div>
        </div>
      )}

      {tab === 'LOGS' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          {data.auditLogs.map((log) => (
            <div key={log.id} className="text-xs flex justify-between py-2 border-b last:border-b-0 border-slate-100">
              <span>
                <strong>{log.action}</strong> on {log.entityType} #{log.entityId || '—'} (Actor #{log.actorId})
              </span>
              <span className="text-slate-400">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
