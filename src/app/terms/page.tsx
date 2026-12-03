import { getServerLang } from '@/lib/server-i18n';

export const dynamic = 'force-dynamic';

export default async function TermsPage() {
  const lang = await getServerLang();
  const isBn = lang === 'bn';
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 bg-white border border-slate-200 rounded-2xl my-8 space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">
        {isBn ? 'ব্যবহারের শর্তাবলী (Terms of Use)' : 'Terms of Use'}
      </h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        {isBn
          ? 'হাটবাজার প্ল্যাটফর্ম ব্যবহার করে আপনি বাংলাদেশের প্রচলিত ই-কমার্স ও ডিজিটাল নিরাপত্তা আইন মেনে চলতে সম্মত হচ্ছেন। বিক্রেতা সঠিক পণ্যের বিবরণ দেবেন এবং ক্রেতা পণ্য যাচাই করে পেমেন্ট করবেন। প্রতারণা বা নিষিদ্ধ পণ্য পোস্ট করলে অ্যাকাউন্ট স্থায়ীভাবে বন্ধ করা হতে পারে।'
          : 'By using HaatBazar, you agree to comply with Bangladesh e-commerce and digital safety laws. Sellers must provide accurate item descriptions, and fraudulent or prohibited listings will result in permanent suspension.'}
      </p>
    </div>
  );
}
