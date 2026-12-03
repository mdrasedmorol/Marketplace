'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Phone, ShieldCheck, Smartphone, UserCheck } from 'lucide-react';
import { useMarketplace } from '@/components/MarketplaceProvider';

const DEMO_ACCOUNTS = [
  { labelBn: 'ক্রেতা (রিফাত)', labelEn: 'Buyer (Rifat)', phone: '01711000001', role: 'USER' },
  { labelBn: 'ভেরিফাইড বিক্রেতা (তানভীর)', labelEn: 'Seller (Tanvir)', phone: '01711000002', role: 'SELLER' },
  { labelBn: 'দোকানদার (গ্যাজেট বাংলা)', labelEn: 'Shopkeeper (Gadget Bangla)', phone: '01711000003', role: 'SHOP' },
  { labelBn: 'মডারেটর', labelEn: 'Moderator', phone: '01711000004', role: 'MOD' },
  { labelBn: 'অ্যাডমিন', labelEn: 'Admin', phone: '01711000005', role: 'ADMIN' },
];

export default function LoginPage() {
  const router = useRouter();
  const { lang, refreshSession, showToast } = useMarketplace();
  const isBn = lang === 'bn';

  const [mode, setMode] = useState<'OTP' | 'PASSWORD'>('OTP');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed');
        return;
      }
      setOtpSent(true);
      if (data.devOtp) setDevOtp(data.devOtp);
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: otpCode, name: name || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid OTP');
        return;
      }
      await refreshSession();
      showToast(isBn ? 'সফলভাবে লগইন হয়েছে!' : 'Logged in successfully!');
      router.push('/');
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const loginPassword = async (e: React.FormEvent, overrideId?: string, overridePass?: string) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: overrideId || identifier,
          password: overridePass || password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
        return;
      }
      await refreshSession();
      showToast(isBn ? 'স্বাগতম!' : 'Welcome back!');
      router.push('/');
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isBn ? 'লগইন বা সাইনআপ করুন' : 'Sign In or Register'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isBn
              ? 'একই অ্যাকাউন্ট দিয়ে কিনুন এবং বিক্রি করুন'
              : 'One account for both buying and selling'}
          </p>
        </div>

        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl text-sm font-semibold">
          <button
            onClick={() => {
              setMode('OTP');
              setError('');
            }}
            className={`py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
              mode === 'OTP' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            {isBn ? 'মোবাইল + OTP' : 'Mobile OTP'}
          </button>
          <button
            onClick={() => {
              setMode('PASSWORD');
              setError('');
            }}
            className={`py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
              mode === 'PASSWORD' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            {isBn ? 'পাসওয়ার্ড' : 'Password'}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {mode === 'OTP' ? (
          !otpSent ? (
            <form onSubmit={requestOtp} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {isBn ? 'মোবাইল নম্বর (বাংলাদেশ)' : 'Mobile Number'}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    placeholder="017XXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-emerald-500 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {isBn ? 'আপনার নাম (নতুন অ্যাকাউন্ট হলে)' : 'Your Name (if new)'}
                </label>
                <input
                  type="text"
                  placeholder={isBn ? 'যেমন: তানভীর আহমেদ' : 'e.g. Tanvir Ahmed'}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-emerald-500 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition"
              >
                {isBn ? 'OTP পাঠান' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-4">
              {devOtp && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
                  <span>
                    {isBn ? 'ডেমো OTP কোড:' : 'Demo OTP Code:'} <strong>{devOtp}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpCode(devOtp)}
                    className="px-2 py-1 rounded bg-amber-400 text-slate-950 font-bold"
                  >
                    {isBn ? 'অটো-ফিল' : 'Auto-fill'}
                  </button>
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {isBn ? '৬ সংখ্যার OTP দিন' : 'Enter 6-digit OTP'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-emerald-500 text-center tracking-widest font-bold text-lg"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
              >
                {isBn ? 'ভেরিফাই ও লগইন' : 'Verify & Login'}
              </button>
              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className="w-full text-xs text-slate-500 hover:underline"
              >
                {isBn ? 'নম্বর পরিবর্তন করুন' : 'Change phone number'}
              </button>
            </form>
          )
        ) : (
          <form onSubmit={loginPassword} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {isBn ? 'মোবাইল নম্বর বা ইমেইল' : 'Phone or Email'}
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="01711000001"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-emerald-500 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {isBn ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-emerald-500 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
            >
              {isBn ? 'লগইন করুন' : 'Sign In'}
            </button>
          </form>
        )}

        {/* Quick Demo Logins */}
        <div className="pt-4 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-500 mb-2.5 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
            {isBn ? 'দ্রুত ডেমো অ্যাকাউন্ট (পাসওয়ার্ড: password123)' : 'Quick Demo Accounts (password123)'}
          </p>
          <div className="grid grid-cols-1 gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.phone}
                type="button"
                onClick={(e) => loginPassword(e, acc.phone, 'password123')}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-xs transition"
              >
                <span className="font-semibold text-slate-800">
                  {isBn ? acc.labelBn : acc.labelEn}
                </span>
                <span className="text-slate-500 font-mono">{acc.phone}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
