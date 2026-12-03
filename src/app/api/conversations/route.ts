import { NextResponse } from 'next/server';
import { and, desc, eq, inArray, isNull, ne, or } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import {
  conversations,
  listingImages,
  listings,
  messages,
  users,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await db
    .select()
    .from(conversations)
    .where(or(eq(conversations.buyerId, user.id), eq(conversations.sellerId, user.id)))
    .orderBy(desc(conversations.lastMessageAt));

  if (rows.length === 0) return NextResponse.json({ conversations: [] });

  const listingIds = Array.from(new Set(rows.map((r) => r.listingId)));
  const listingRows = await db.select().from(listings).where(inArray(listings.id, listingIds));
  const listingMap = new Map(listingRows.map((l) => [l.id, l]));

  const imgRows = await db
    .select()
    .from(listingImages)
    .where(inArray(listingImages.listingId, listingIds));
  const imgMap = new Map<number, string>();
  for (const img of imgRows) {
    if (!imgMap.has(img.listingId)) imgMap.set(img.listingId, img.url);
  }

  const userIds = Array.from(new Set(rows.flatMap((r) => [r.buyerId, r.sellerId])));
  const userRows = await db.select().from(users).where(inArray(users.id, userIds));
  const userMap = new Map(userRows.map((u) => [u.id, u]));

  const convIds = rows.map((r) => r.id);
  const allMsgs = await db
    .select()
    .from(messages)
    .where(inArray(messages.conversationId, convIds))
    .orderBy(desc(messages.createdAt));

  const hydrated = rows.map((c) => {
    const l = listingMap.get(c.listingId);
    const otherId = c.buyerId === user.id ? c.sellerId : c.buyerId;
    const other = userMap.get(otherId);
    const convMsgs = allMsgs.filter((m) => m.conversationId === c.id);
    const lastMsg = convMsgs[0] || null;
    const unreadCount = convMsgs.filter((m) => m.senderId !== user.id && !m.readAt).length;

    return {
      ...c,
      listing: l
        ? {
            id: l.id,
            title: l.title,
            slug: l.slug,
            price: l.price,
            status: l.status,
            image: imgMap.get(l.id) || '/demo/iphone14-1.svg',
          }
        : null,
      otherUser: {
        id: otherId,
        name: other?.name || 'User',
        phone: c.showSellerPhone && otherId === c.sellerId ? other?.phone : null,
      },
      lastMessage: lastMsg,
      unreadCount,
    };
  });

  return NextResponse.json({ conversations: hydrated });
}

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'লগইন করুন' }, { status: 401 });

  const { listingId } = await req.json();
  const [listing] = await db
    .select()
    .from(listings)
    .where(eq(listings.id, Number(listingId)))
    .limit(1);

  if (!listing) return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
  if (listing.sellerId === user.id) {
    return NextResponse.json({ error: 'নিজের পণ্যে চ্যাট করা যাবে না' }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.listingId, listing.id), eq(conversations.buyerId, user.id)))
    .limit(1);

  if (existing) {
    return NextResponse.json({ ok: true, conversation: existing });
  }

  const [created] = await db
    .insert(conversations)
    .values({
      listingId: listing.id,
      buyerId: user.id,
      sellerId: listing.sellerId,
    })
    .returning();

  return NextResponse.json({ ok: true, conversation: created }, { status: 201 });
}
