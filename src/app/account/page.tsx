'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BadgeCheck, MapPin, Plus, ShieldAlert, Trash2, User } from 'lucide-react';
import { useMarketplace } from '@/components/MarketplaceProvider';
import { BD_LOCATIONS } from '@/lib/locations';

interface AddressRow {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  details: string;
}

export default function AccountPage() {
  const router = useRouter();
  const { lang, user, refreshSession, showToast } = useMarketplace();
  const isBn = lang === 'bn';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [newAddrDetails, setNewAddrDetails] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setEmail(user.email || '');
    setBio(user.bio || '');
    fetch('/api/addresses')
      .then((r) => r.json())
      .then((d) => setAddresses(d.addresses || []));
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/account', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        bio,
        newPassword: newPassword.length >= 6 ? newPassword : undefined,
      }),
    });
    if (res.ok) {
      setNewPassword('');
      await refreshSession();
      showToast(isBn ? 'প্রোফাইল আপডেট হয়েছে' : 'Profile updated');
    }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const res = await fetch('/api/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Home',
        recipientName: user.name,
        phone: user.phone,
        division: user.division || 'dhaka',
        district: user.district || 'Dhaka',
        area: user.area || 'Mirpur',
        details: newAddrDetails,
        isDefault: true,
      }),
    });
    if (res.ok) {
      setNewAddrDetails('');
      const d = await fetch('/api/addresses').then((r) => r.json());
      setAddresses(d.addresses || []);
    }
  };

  const deleteAddress = async (id: number) => {
    await fetch(`/api/addresses?id=${id}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  const deleteAccount = async () => {
    if (!confirm(isBn ? 'আপনি কি অ্যাকাউন্ট ডিলিট করতে চান?' : 'Delete your account?')) return;
    await fetch('/api/account', { method: 'DELETE' });
    await refreshSession();
    router.push('/');
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <Link href="/login" className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold">
          {isBn ? 'লগইন করুন' : 'Login'}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xl">
            <User className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">{user.name}</h1>
              {user.phoneVerifiedAt && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {isBn ? 'ফোন ভেরিফাইড' : 'Phone Verified'}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500">{user.phone} • Role: {user.role}</p>
          </div>
        </div>
        <Link
          href="/dashboard"
          className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold"
        >
          {isBn ? 'সেলার ড্যাশবোর্ড' : 'Seller Dashboard'}
        </Link>
      </div>

      {/* Profile Settings */}
      <form
        onSubmit={saveProfile}
        className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4"
      >
        <h2 className="font-bold text-lg text-slate-900">
          {isBn ? 'প্রোফাইল ও নিরাপত্তা' : 'Profile & Security'}
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              {isBn ? 'নাম' : 'Full Name'}
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">
              {isBn ? 'ইমেইল (ঐচ্ছিক)' : 'Email (Optional)'}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 block mb-1">
            {isBn ? 'বায়ো' : 'Bio'}
          </label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 block mb-1">
            {isBn ? 'নতুন পাসওয়ার্ড (পরিবর্তন করতে চাইলে)' : 'New Password (optional)'}
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="••••••"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
        >
          {isBn ? 'পরিবর্তন সেভ করুন' : 'Save Changes'}
        </button>
      </form>

      {/* Addresses */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
        <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-emerald-600" />
          {isBn ? 'সংরক্ষিত ঠিকানা' : 'Saved Addresses'}
        </h2>
        <div className="space-y-2">
          {addresses.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between p-3 rounded-xl border border-slate-200 text-sm"
            >
              <div>
                <p className="font-semibold text-slate-800">{a.details}</p>
                <p className="text-xs text-slate-500">
                  {a.area}, {a.district} • {a.phone}
                </p>
              </div>
              <button
                onClick={() => deleteAddress(a.id)}
                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={addAddress} className="flex gap-2">
          <input
            required
            value={newAddrDetails}
            onChange={(e) => setNewAddrDetails(e.target.value)}
            placeholder={
              isBn
                ? `নতুন ঠিকানা যোগ করুন (${BD_LOCATIONS[0].districts[0].nameBn})...`
                : 'Add street address...'
            }
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            {isBn ? 'যোগ' : 'Add'}
          </button>
        </form>
      </div>

      {/* Danger Zone */}
      <div className="bg-rose-50 border border-rose-200 rounded-3xl p-6 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-6 h-6 text-rose-600" />
          <div>
            <h3 className="font-bold text-rose-900 text-sm">
              {isBn ? 'অ্যাকাউন্ট ডিঅ্যাক্টিভেট / ডিলিট' : 'Deactivate / Delete Account'}
            </h3>
            <p className="text-xs text-rose-700">
              {isBn
                ? 'এটি আপনার অ্যাকাউন্ট নিষ্ক্রিয় করে দেবে।'
                : 'This will deactivate your account and log you out.'}
            </p>
          </div>
        </div>
        <button
          onClick={deleteAccount}
          className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
        >
          {isBn ? 'অ্যাকাউন্ট ডিলিট করুন' : 'Delete Account'}
        </button>
      </div>
    </div>
  );
}
