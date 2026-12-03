import { asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import {
  categories,
  listingImages,
  listings,
  listingVariants,
  sellerProfiles,
  users,
} from '@/db/schema';
import { expandSearchTerms } from './safety';

export interface HydratedListing {
  id: number;
  sellerId: number;
  categoryId: number;
  title: string;
  slug: string;
  description: string;
  condition: string;
  price: number;
  originalPrice: number | null;
  isNegotiable: boolean;
  allowDirectDeal: boolean;
  allowCheckout: boolean;
  quantity: number;
  sku: string | null;
  warranty: string | null;
  returnPolicy: string | null;
  videoUrl: string | null;
  division: string;
  district: string;
  area: string;
  status: string;
  rejectReason: string | null;
  flaggedKeywords: string[];
  attributes: Record<string, string>;
  viewsCount: number;
  isFeatured: boolean;
  featuredUntil: Date | null;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
  images: { id: number; url: string; position: number }[];
  variants: { id: number; sku: string | null; options: Record<string, string>; price: number; stock: number }[];
  category: typeof categories.$inferSelect | null;
  seller: {
    id: number;
    name: string;
    phone: string;
    division: string | null;
    district: string | null;
    area: string | null;
    phoneVerified: boolean;
    shopName: string | null;
    shopSlug: string | null;
    verificationStatus: string;
    avgRating: number;
    reviewCount: number;
    totalSales: number;
    responseMinutes: number;
  };
}

export interface ListingFilterParams {
  q?: string;
  category?: string;
  condition?: string; // NEW | LIKE_NEW | GOOD | FAIR | USED (all non-NEW)
  minPrice?: number;
  maxPrice?: number;
  division?: string;
  district?: string;
  verifiedOnly?: boolean;
  negotiableOnly?: boolean;
  dealType?: 'direct' | 'checkout' | '';
  sellerId?: number;
  status?: string;
  sort?: 'relevance' | 'latest' | 'price_asc' | 'price_desc';
  limit?: number;
}

function similarityScore(text: string, terms: string[]): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (lower.includes(term)) {
      score += 10;
    } else if (term.length >= 4) {
      // Simple typo tolerance: check 3-char prefixes/substrings
      const slice = term.slice(0, term.length - 1);
      if (lower.includes(slice)) score += 4;
    }
  }
  return score;
}

export async function queryListings(params: ListingFilterParams = {}): Promise<HydratedListing[]> {
  await ensureDbReady();

  const targetStatus = params.status || 'ACTIVE';
  const baseRows = await db
    .select()
    .from(listings)
    .where(targetStatus === 'ALL' ? undefined : eq(listings.status, targetStatus))
    .orderBy(desc(listings.isFeatured), desc(listings.createdAt));

  if (baseRows.length === 0) return [];

  const allCats = await db.select().from(categories);
  const catMap = new Map(allCats.map((c) => [c.id, c]));

  const sellerIds = Array.from(new Set(baseRows.map((l) => l.sellerId)));
  const sellerRows = await db.select().from(users).where(inArray(users.id, sellerIds));
  const sellerMap = new Map(sellerRows.map((u) => [u.id, u]));

  const spRows = await db
    .select()
    .from(sellerProfiles)
    .where(inArray(sellerProfiles.userId, sellerIds));
  const spMap = new Map(spRows.map((s) => [s.userId, s]));

  const listingIds = baseRows.map((l) => l.id);
  const imgRows = await db
    .select()
    .from(listingImages)
    .where(inArray(listingImages.listingId, listingIds))
    .orderBy(asc(listingImages.position));
  const imgMap = new Map<number, { id: number; url: string; position: number }[]>();
  for (const img of imgRows) {
    const arr = imgMap.get(img.listingId) || [];
    arr.push({ id: img.id, url: img.url, position: img.position });
    imgMap.set(img.listingId, arr);
  }

  const varRows = await db
    .select()
    .from(listingVariants)
    .where(inArray(listingVariants.listingId, listingIds));
  const varMap = new Map<number, HydratedListing['variants']>();
  for (const v of varRows) {
    const arr = varMap.get(v.listingId) || [];
    arr.push({ id: v.id, sku: v.sku, options: v.options, price: v.price, stock: v.stock });
    varMap.set(v.listingId, arr);
  }

  const searchTerms = params.q?.trim() ? expandSearchTerms(params.q) : [];

  let hydrated: (HydratedListing & { _score: number })[] = baseRows.map((l) => {
    const cat = catMap.get(l.categoryId) || null;
    const u = sellerMap.get(l.sellerId);
    const sp = spMap.get(l.sellerId);
    const searchableText = [
      l.title,
      l.description,
      cat?.nameBn || '',
      cat?.nameEn || '',
      l.area,
      l.district,
      Object.values(l.attributes || {}).join(' '),
    ].join(' ');

    const titleScore = searchTerms.length > 0 ? similarityScore(l.title, searchTerms) * 2 : 0;
    const bodyScore = searchTerms.length > 0 ? similarityScore(searchableText, searchTerms) : 0;

    return {
      ...l,
      images: imgMap.get(l.id) || [],
      variants: varMap.get(l.id) || [],
      category: cat,
      seller: {
        id: l.sellerId,
        name: u?.name || 'Seller',
        phone: u?.phone || '',
        division: u?.division ?? null,
        district: u?.district ?? null,
        area: u?.area ?? null,
        phoneVerified: Boolean(u?.phoneVerifiedAt),
        shopName: sp?.shopName ?? null,
        shopSlug: sp?.slug ?? null,
        verificationStatus: sp?.verificationStatus ?? 'UNVERIFIED',
        avgRating: sp?.avgRating ?? 0,
        reviewCount: sp?.reviewCount ?? 0,
        totalSales: sp?.totalSales ?? 0,
        responseMinutes: sp?.responseMinutes ?? 15,
      },
      _score: titleScore + bodyScore + (l.isFeatured ? 5 : 0),
    };
  });

  if (searchTerms.length > 0) {
    hydrated = hydrated.filter((item) => {
      const score = item._score - (item.isFeatured ? 5 : 0);
      return score > 0;
    });
  }

  if (params.category && params.category !== 'all') {
    hydrated = hydrated.filter((i) => i.category?.slug === params.category);
  }

  if (params.condition && params.condition !== 'all') {
    if (params.condition === 'USED') {
      hydrated = hydrated.filter((i) => i.condition !== 'NEW');
    } else {
      hydrated = hydrated.filter((i) => i.condition === params.condition);
    }
  }

  if (typeof params.minPrice === 'number' && !Number.isNaN(params.minPrice)) {
    hydrated = hydrated.filter((i) => i.price >= params.minPrice!);
  }
  if (typeof params.maxPrice === 'number' && !Number.isNaN(params.maxPrice)) {
    hydrated = hydrated.filter((i) => i.price <= params.maxPrice!);
  }
  if (params.division && params.division !== 'all') {
    hydrated = hydrated.filter((i) => i.division.toLowerCase() === params.division!.toLowerCase());
  }
  if (params.district && params.district !== 'all') {
    hydrated = hydrated.filter((i) => i.district.toLowerCase() === params.district!.toLowerCase());
  }
  if (params.verifiedOnly) {
    hydrated = hydrated.filter((i) => i.seller.verificationStatus === 'VERIFIED');
  }
  if (params.negotiableOnly) {
    hydrated = hydrated.filter((i) => i.isNegotiable);
  }
  if (params.dealType === 'direct') {
    hydrated = hydrated.filter((i) => i.allowDirectDeal);
  } else if (params.dealType === 'checkout') {
    hydrated = hydrated.filter((i) => i.allowCheckout);
  }
  if (typeof params.sellerId === 'number') {
    hydrated = hydrated.filter((i) => i.sellerId === params.sellerId);
  }

  const sort = params.sort || (searchTerms.length > 0 ? 'relevance' : 'latest');
  hydrated.sort((a, b) => {
    if (sort === 'price_asc') return a.price - b.price;
    if (sort === 'price_desc') return b.price - a.price;
    if (sort === 'relevance') {
      if (b._score !== a._score) return b._score - a._score;
    }
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const sliced = params.limit ? hydrated.slice(0, params.limit) : hydrated;
  return sliced.map(({ _score: _, ...rest }) => rest);
}

export async function getListingBySlugOrId(slugOrId: string): Promise<HydratedListing | null> {
  await ensureDbReady();
  const isNumeric = /^\d+$/.test(slugOrId);
  const [row] = await db
    .select()
    .from(listings)
    .where(isNumeric ? eq(listings.id, Number(slugOrId)) : eq(listings.slug, slugOrId))
    .limit(1);

  if (!row) return null;
  const all = await queryListings({ status: 'ALL' });
  return all.find((x) => x.id === row.id) || null;
}
