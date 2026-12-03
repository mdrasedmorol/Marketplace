import { getServerLang } from '@/lib/server-i18n';

export const dynamic = 'force-dynamic';

export default async function PrivacyPage() {
  const lang = await getServerLang();
  const isBn = lang === 'bn';
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 bg-white border border-slate-200 rounded-2xl my-8 space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">
        {isBn ? 'গোপনীয়তা নীতি (Privacy Policy)' : 'Privacy Policy'}
      </h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        {isBn
          ? 'আমরা ডেটা মিনিমাইজেশন নীতি অনুসরণ করি। আপনার ফোন নম্বর ডিফল্টভাবে অন্য ইউজারদের কাছে গোপন থাকে এবং শুধু আপনার অনুমতিতে চ্যাটে দেখানো হয়। আপনি যেকোনো সময় অ্যাকাউন্ট সেটিংস থেকে আপনার অ্যাকাউন্ট ও ডেটা ডিলিট করতে পারবেন।'
          : 'We practice data minimization. Your phone number is hidden by default and only revealed in chat if you choose to enable it. You can deactivate or delete your account anytime from Account Settings.'}
      </p>
    </div>
  );
}
