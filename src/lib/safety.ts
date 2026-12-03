export const DEFAULT_PROHIBITED_KEYWORDS = [
  'weapon',
  'gun',
  'pistol',
  'ammo',
  'অস্ত্র',
  'বন্দুক',
  'পিস্তল',
  'মাদক',
  'ইয়াবা',
  'গাঁজা',
  'drug',
  'cocaine',
  'yaba',
  'stolen',
  'চোরাই',
  'counterfeit',
  'নকল টাকা',
  'fake currency',
  'explosive',
  'বিস্ফোরক',
];

export const PROFANITY_LIST = [
  'scam',
  'fraud',
  'idiot',
  'বাজে',
  'প্রতারক',
  'বাটপার',
];

export function findProhibitedKeywords(
  text: string,
  customList?: string[]
): string[] {
  const lower = text.toLowerCase();
  const list = customList && customList.length > 0 ? customList : DEFAULT_PROHIBITED_KEYWORDS;
  return list.filter((kw) => lower.includes(kw.toLowerCase()));
}

export function detectScamSignals(message: string): {
  hasWarning: boolean;
  reasons: string[];
} {
  const lower = message.toLowerCase();
  const reasons: string[] = [];

  if (
    /advance|অগ্রিম|আগে টাকা|bKash send money|send money first|নগদে আগে/i.test(
      lower
    )
  ) {
    reasons.push('off_platform_advance');
  }
  if (/http:\/\/|https:\/\/|bit\.ly|tinyurl|whatsapp\.com\/|t\.me\//i.test(lower)) {
    reasons.push('external_link');
  }

  return {
    hasWarning: reasons.length > 0,
    reasons,
  };
}

export function maskProfanity(message: string): string {
  let clean = message;
  for (const word of PROFANITY_LIST) {
    const regex = new RegExp(word, 'gi');
    clean = clean.replace(regex, '***');
  }
  return clean;
}

export const SEARCH_SYNONYMS: Record<string, string[]> = {
  মোবাইল: ['phone', 'mobile', 'smartphone', 'iphone', 'samsung', 'ফোন'],
  ফোন: ['phone', 'mobile', 'smartphone', 'মোবাইল'],
  phone: ['মোবাইল', 'ফোন', 'mobile', 'smartphone'],
  mobile: ['মোবাইল', 'ফোন', 'phone'],
  ল্যাপটপ: ['laptop', 'macbook', 'notebook', 'কম্পিউটার'],
  laptop: ['ল্যাপটপ', 'macbook', 'notebook'],
  বাইক: ['bike', 'motorcycle', 'মোটরসাইকেল', 'স্কুটার'],
  মোটরসাইকেল: ['bike', 'motorcycle', 'বাইক'],
  bike: ['বাইক', 'মোটরসাইকেল', 'motorcycle'],
  গাড়ি: ['car', 'sedan', 'toyota', 'vehicle'],
  car: ['গাড়ি', 'toyota', 'vehicle'],
  ফার্নিচার: ['furniture', 'sofa', 'bed', 'table', 'আসবাবপত্র'],
  furniture: ['ফার্নিচার', 'আসবাবপত্র', 'sofa', 'bed'],
  ফ্যাশন: ['fashion', 'shirt', 'saree', 'panjabi', 'পোশাক'],
  জামা: ['shirt', 'panjabi', 'dress', 'পোশাক'],
};

export function expandSearchTerms(query: string): string[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const expanded = new Set<string>(tokens);
  for (const token of tokens) {
    const syns = SEARCH_SYNONYMS[token];
    if (syns) {
      syns.forEach((s) => expanded.add(s.toLowerCase()));
    }
  }
  return Array.from(expanded);
}
