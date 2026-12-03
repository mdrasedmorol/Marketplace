import { NextResponse } from 'next/server';
import { and, asc, eq, inArray, isNull, ne } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import {
  conversations,
  listingImages,
  listings,
  messages,
  notifications,
  offers,
  users,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { detectScamSignals, maskProfanity } from '@/lib/safety';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const convId = Number(id);
  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, convId))
    .limit(1);

  if (!conv || (conv.buyerId !== user.id && conv.sellerId !== user.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Mark incoming messages as read
  await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(messages.conversationId, convId),
        ne(messages.senderId, user.id),
        isNull(messages.readAt)
      )
    );

  const msgRows = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, convId))
    .orderBy(asc(messages.createdAt));

  const offerRows = await db
    .select()
    .from(offers)
    .where(eq(offers.conversationId, convId));
  const offerMap = new Map(offerRows.map((o) => [o.id, o]));

  const [listing] = await db
    .select()
    .from(listings)
    .where(eq(listings.id, conv.listingId))
    .limit(1);
  const [img] = await db
    .select()
    .from(listingImages)
    .where(eq(listingImages.listingId, conv.listingId))
    .limit(1);

  const [buyer, seller] = await Promise.all([
    db.select().from(users).where(eq(users.id, conv.buyerId)).limit(1),
    db.select().from(users).where(eq(users.id, conv.sellerId)).limit(1),
  ]);

  const sellerUser = seller[0];
  const buyerUser = buyer[0];

  return NextResponse.json({
    conversation: {
      ...conv,
      listing: listing
        ? {
            id: listing.id,
            title: listing.title,
            slug: listing.slug,
            price: listing.price,
            status: listing.status,
            isNegotiable: listing.isNegotiable,
            image: img?.url || '/demo/iphone14-1.svg',
          }
        : null,
      buyer: { id: conv.buyerId, name: buyerUser?.name || 'Buyer' },
      seller: {
        id: conv.sellerId,
        name: sellerUser?.name || 'Seller',
        phone: conv.showSellerPhone || user.id === conv.sellerId ? sellerUser?.phone : null,
      },
    },
    messages: msgRows.map((m) => ({
      ...m,
      offer: m.offerId ? offerMap.get(m.offerId) || null : null,
    })),
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const convId = Number(id);
  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, convId))
    .limit(1);

  if (!conv || (conv.buyerId !== user.id && conv.sellerId !== user.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (conv.blockedById) {
    return NextResponse.json({ error: 'এই কথোপকথন ব্লক করা আছে' }, { status: 403 });
  }

  const { body, attachmentUrl } = await req.json();
  const rawBody = String(body || '').trim();
  if (!rawBody && !attachmentUrl) {
    return NextResponse.json({ error: 'মেসেজ লিখুন' }, { status: 400 });
  }

  const cleanBody = maskProfanity(rawBody || 'ছবি পাঠানো হয়েছে');
  const scamCheck = detectScamSignals(cleanBody);

  const [created] = await db
    .insert(messages)
    .values({
      conversationId: convId,
      senderId: user.id,
      body: cleanBody,
      attachmentUrl: attachmentUrl || null,
    })
    .returning();

  await db
    .update(conversations)
    .set({ lastMessageAt: new Date() })
    .where(eq(conversations.id, convId));

  const recipientId = conv.buyerId === user.id ? conv.sellerId : conv.buyerId;
  await db.insert(notifications).values({
    userId: recipientId,
    type: 'MESSAGE',
    titleBn: `${user.name} নতুন মেসেজ পাঠিয়েছেন`,
    titleEn: `New message from ${user.name}`,
    bodyBn: cleanBody.slice(0, 80),
    bodyEn: cleanBody.slice(0, 80),
    link: `/messages?c=${convId}`,
  });

  return NextResponse.json({
    ok: true,
    message: created,
    scamWarning: scamCheck.hasWarning,
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const convId = Number(id);
  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, convId))
    .limit(1);

  if (!conv || (conv.buyerId !== user.id && conv.sellerId !== user.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const body = await req.json();
  const updates: Partial<typeof conversations.$inferInsert> = {};

  if (typeof body.showSellerPhone === 'boolean' && user.id === conv.sellerId) {
    updates.showSellerPhone = body.showSellerPhone;
  }

  if (body.toggleBlock === true) {
    if (conv.blockedById === user.id) {
      updates.blockedById = null;
    } else if (!conv.blockedById) {
      updates.blockedById = user.id;
    }
  }

  const [updated] = await db
    .update(conversations)
    .set(updates)
    .where(eq(conversations.id, convId))
    .returning();

  return NextResponse.json({ ok: true, conversation: updated });
}
