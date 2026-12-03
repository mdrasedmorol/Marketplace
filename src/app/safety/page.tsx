import { ShieldAlert, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { getServerLang } from '@/lib/server-i18n';

export const dynamic = 'force-dynamic';

export default async function SafetyPage() {
  const lang = await getServerLang();
  const isBn = lang === 'bn';

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-emerald-900 text-white rounded-3xl p-8">
        <div className="flex items-center gap-3 mb-2">
          <ShieldCheck className="w-8 h-8 text-amber-300" />
          <h1 className="text-2xl sm:text-3xl font-bold">
            {isBn ? 'নিরাপদ কেনাবেচার গাইডলাইন' : 'Trust & Safety Guidelines'}
          </h1>
        </div>
        <p className="text-emerald-100 text-sm sm:text-base">
          {isBn
            ? 'হাটবাজারে নিরাপদ লেনদেনের জন্য নিচের পরামর্শগুলো অনুসরণ করুন।'
            : 'Follow these essential rules to buy and sell safely on HaatBazar.'}
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            {isBn ? 'ক্রেতাদের জন্য' : 'For Buyers'}
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
            <li>{isBn ? 'ডাইরেক্ট ডিলে জনসমাগমপূর্ণ স্থানে দেখা করুন।' : 'Meet in well-lit public places for direct deals.'}</li>
            <li>{isBn ? 'অগ্রিম বিকাশ/নগদ সেন্ড মানি করবেন না; প্ল্যাটফর্ম এসক্রো ব্যবহার করুন।' : 'Never send off-platform advance money; use Escrow protection.'}</li>
            <li>{isBn ? 'ফোন/ল্যাপটপ কেনার আগে IMEI ও বিল যাচাই করুন।' : 'Inspect device condition, IMEI, and warranty receipts before paying.'}</li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            {isBn ? 'নিষিদ্ধ পণ্য' : 'Prohibited Items'}
          </h2>
          <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
            <li>{isBn ? 'যেকোনো অস্ত্র, বিস্ফোরক বা অবৈধ সামগ্রী।' : 'Weapons, explosives, or illegal goods.'}</li>
            <li>{isBn ? 'মাদকদ্রব্য, প্রেসক্রিপশনবিহীন ওষুধ।' : 'Narcotics or unprescribed pharmaceuticals.'}</li>
            <li>{isBn ? 'চোরাই বা নকল পণ্য ও জাল ডকুমেন্ট।' : 'Stolen, counterfeit items, or forged documents.'}</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
