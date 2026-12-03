const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function formatNumber(num: number, lang: 'bn' | 'en'): string {
  const formatted = new Intl.NumberFormat('en-IN').format(Math.round(num));
  return lang === 'bn' ? toBnDigits(formatted) : formatted;
}

export function formatPrice(amount: number, lang: 'bn' | 'en'): string {
  return `৳ ${formatNumber(amount, lang)}`;
}

export function formatRelativeTime(dateInput: Date | string, lang: 'bn' | 'en'): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return lang === 'bn' ? `${toBnDigits(diffMin)} মিনিট আগে` : `${diffMin}m ago`;
  }
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) {
    return lang === 'bn' ? `${toBnDigits(diffHour)} ঘণ্টা আগে` : `${diffHour}h ago`;
  }
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) {
    return lang === 'bn' ? `${toBnDigits(diffDay)} দিন আগে` : `${diffDay}d ago`;
  }
  return date.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function slugify(text: string): string {
  const ascii = text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${ascii || 'item'}-${suffix}`;
}

export const CONDITION_LABELS: Record<
  string,
  { bn: string; en: string; color: string }
> = {
  NEW: { bn: 'নতুন', en: 'New', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  LIKE_NEW: { bn: 'লাইক-নিউ', en: 'Like New', color: 'bg-sky-100 text-sky-800 border-sky-200' },
  GOOD: { bn: 'ভালো', en: 'Good', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  FAIR: { bn: 'ব্যবহারযোগ্য', en: 'Fair', color: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export const ORDER_STATUS_LABELS: Record<
  string,
  { bn: string; en: string; color: string }
> = {
  PENDING: { bn: 'পেন্ডিং', en: 'Pending', color: 'bg-amber-100 text-amber-800' },
  CONFIRMED: { bn: 'কনফার্মড', en: 'Confirmed', color: 'bg-sky-100 text-sky-800' },
  SHIPPED: { bn: 'শিপড', en: 'Shipped', color: 'bg-indigo-100 text-indigo-800' },
  DELIVERED: { bn: 'ডেলিভার্ড', en: 'Delivered', color: 'bg-teal-100 text-teal-800' },
  COMPLETED: { bn: 'সম্পন্ন', en: 'Completed', color: 'bg-emerald-100 text-emerald-800' },
  CANCELLED: { bn: 'বাতিল', en: 'Cancelled', color: 'bg-rose-100 text-rose-800' },
  RETURNED: { bn: 'রিটার্ন', en: 'Returned', color: 'bg-orange-100 text-orange-800' },
};

export const LISTING_STATUS_LABELS: Record<
  string,
  { bn: string; en: string; color: string }
> = {
  DRAFT: { bn: 'ড্রাফট', en: 'Draft', color: 'bg-slate-100 text-slate-700' },
  PENDING_REVIEW: { bn: 'রিভিউতে আছে', en: 'Pending Review', color: 'bg-amber-100 text-amber-800' },
  ACTIVE: { bn: 'সক্রিয়', en: 'Active', color: 'bg-emerald-100 text-emerald-800' },
  SOLD: { bn: 'বিক্রি হয়েছে', en: 'Sold', color: 'bg-indigo-100 text-indigo-800' },
  EXPIRED: { bn: 'মেয়াদ শেষ', en: 'Expired', color: 'bg-orange-100 text-orange-800' },
  REJECTED: { bn: 'বাতিলকৃত', en: 'Rejected', color: 'bg-rose-100 text-rose-800' },
};
