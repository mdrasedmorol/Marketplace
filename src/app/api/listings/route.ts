import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import {
  auditLogs,
  listingImages,
  listings,
  listingVariants,
  platformSettings,
  sellerProfiles,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { slugify } from '@/lib/format';
import { queryListings } from '@/lib/listings-query';
import { findProhibitedKeywords } from '@/lib/safety';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const items = await queryListings({
      q: searchParams.get('q') || undefined,
      category: searchParams.get('category') || undefined,
      condition: searchParams.get('condition') || undefined,
      minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
      maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
      division: searchParams.get('division') || undefined,
      district: searchParams.get('district') || undefined,
      verifiedOnly: searchParams.get('verifiedOnly') === 'true',
      negotiableOnly: searchParams.get('negotiableOnly') === 'true',
      dealType: (searchParams.get('dealType') as 'direct' | 'checkout' | '') || undefined,
      sellerId: searchParams.get('sellerId') ? Number(searchParams.get('sellerId')) : undefined,
      status: searchParams.get('status') || 'ACTIVE',
      sort: (searchParams.get('sort') as 'relevance' | 'latest' | 'price_asc' | 'price_desc') || undefined,
      limit: searchParams.get('limit') ? Number(searchParams.get('limit')) : undefined,
    });
    return NextResponse.json({ listings: items });
  } catch (err) {
    console.error('GET /api/listings error:', err);
    return NextResponse.json({ error: 'Failed to load listings' }, { status: 500 });
  }
}

const createSchema = z.object({
  title: z.string().trim().min(5, 'টাইটেল কমপক্ষে ৫ অক্ষরের হতে হবে').max(150),
  description: z.string().trim().min(15, 'বিবরণ কমপক্ষে ১৫ অক্ষরের হতে হবে').max(4000),
  categoryId: z.number().int().positive(),
  condition: z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR']),
  price: z.number().int().min(10).max(100000000),
  originalPrice: z.number().int().positive().nullable().optional(),
  isNegotiable: z.boolean().default(false),
  allowDirectDeal: z.boolean().default(true),
  allowCheckout: z.boolean().default(true),
  quantity: z.number().int().min(1).max(10000).default(1),
  sku: z.string().trim().max(60).nullable().optional(),
  warranty: z.string().trim().max(200).nullable().optional(),
  returnPolicy: z.string().trim().max(200).nullable().optional(),
  videoUrl: z.string().trim().max(300).nullable().optional(),
  division: z.string().trim().min(2),
  district: z.string().trim().min(2),
  area: z.string().trim().min(2),
  attributes: z.record(z.string(), z.string()).default({}),
  images: z.array(z.string()).min(1, 'কমপক্ষে ১টি ছবি আপলোড করুন').max(10),
  variants: z
    .array(
      z.object({
        sku: z.string().optional(),
        options: z.record(z.string(), z.string()),
        price: z.number().int().min(10),
        stock: z.number().int().min(0),
      })
    )
    .optional(),
  isDraft: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    await ensureDbReady();
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'লগইন করুন' }, { status: 401 });
    }
    if (user.status !== 'ACTIVE') {
      return NextResponse.json({ error: 'আপনার অ্যাকাউন্ট সাসপেন্ড করা আছে' }, { status: 403 });
    }

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid listing data' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Check prohibited keywords from platformSettings
    const [kwSetting] = await db
      .select()
      .from(platformSettings)
      .where(eq(platformSettings.key, 'prohibited_keywords'))
      .limit(1);
    const customKw = Array.isArray(kwSetting?.value) ? (kwSetting.value as string[]) : undefined;
    const flagged = findProhibitedKeywords(`${data.title} ${data.description}`, customKw);

    // Check duplicate listing for this seller
    const sellerListings = await db
      .select({ id: listings.id, title: listings.title })
      .from(listings)
      .where(eq(listings.sellerId, user.id));
    const hasDuplicate = sellerListings.some(
      (l) => l.title.trim().toLowerCase() === data.title.trim().toLowerCase()
    );
    if (hasDuplicate) {
      return NextResponse.json(
        { error: 'একই শিরোনামে আপনার একটি লিস্টিং ইতিমধ্যে আছে (ডুপ্লিকেট লিস্টিং)।' },
        { status: 409 }
      );
    }

    // Ensure seller has a sellerProfile row
    const [existingSp] = await db
      .select()
      .from(sellerProfiles)
      .where(eq(sellerProfiles.userId, user.id))
      .limit(1);
    if (!existingSp) {
      await db.insert(sellerProfiles).values({
        userId: user.id,
        shopName: user.name,
        slug: slugify(user.name),
        verificationStatus: 'UNVERIFIED',
      });
    }

    // Determine status: Draft -> DRAFT; Flagged or unverified -> PENDING_REVIEW; Verified -> ACTIVE
    const [autoApproveSetting] = await db
      .select()
      .from(platformSettings)
      .where(eq(platformSettings.key, 'auto_approve_verified_sellers'))
      .limit(1);
    const autoApprove = autoApproveSetting?.value !== false;

    let status = 'PENDING_REVIEW';
    if (data.isDraft) {
      status = 'DRAFT';
    } else if (flagged.length > 0) {
      status = 'PENDING_REVIEW';
    } else if (
      autoApprove &&
      (existingSp?.verificationStatus === 'VERIFIED' || Boolean(user.phoneVerifiedAt))
    ) {
      status = 'ACTIVE';
    }

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const [created] = await db
      .insert(listings)
      .values({
        sellerId: user.id,
        categoryId: data.categoryId,
        title: data.title,
        slug: slugify(data.title),
        description: data.description,
        condition: data.condition,
        price: data.price,
        originalPrice: data.originalPrice ?? null,
        isNegotiable: data.isNegotiable,
        allowDirectDeal: data.allowDirectDeal,
        allowCheckout: data.allowCheckout,
        quantity: data.quantity,
        sku: data.sku ?? null,
        warranty: data.warranty ?? null,
        returnPolicy: data.returnPolicy ?? null,
        videoUrl: data.videoUrl ?? null,
        division: data.division,
        district: data.district,
        area: data.area,
        status,
        flaggedKeywords: flagged,
        attributes: data.attributes,
        expiresAt,
      })
      .returning();

    await db.insert(listingImages).values(
      data.images.map((url, idx) => ({
        listingId: created.id,
        url,
        position: idx,
      }))
    );

    if (data.variants && data.variants.length > 0) {
      await db.insert(listingVariants).values(
        data.variants.map((v) => ({
          listingId: created.id,
          sku: v.sku || null,
          options: v.options,
          price: v.price,
          stock: v.stock,
        }))
      );
    }

    await db.insert(auditLogs).values({
      actorId: user.id,
      action: 'LISTING_CREATED',
      entityType: 'LISTING',
      entityId: created.id,
      details: { status, flaggedCount: flagged.length },
    });

    return NextResponse.json({ ok: true, listing: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/listings error:', err);
    return NextResponse.json({ error: 'লিস্টিং তৈরি করতে সমস্যা হয়েছে' }, { status: 500 });
  }
}
