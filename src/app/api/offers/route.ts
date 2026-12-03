import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import {
  conversations,
  listings,
  messages,
  notifications,
  offers,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'লগইন করুন' }, { status: 401 });

  const { listingId, amount, note } = await req.json();
  const numericAmount = Math.round(Number(amount));
  if (!listingId || !numericAmount || numericAmount < 10) {
    return NextResponse.json({ error: 'সঠিক অফার মূল্য দিন' }, { status: 400 });
  }

  const [listing] = await db
    .select()
    .from(listings)
    .where(eq(listings.id, Number(listingId)))
    .limit(1);

  if (!listing) return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
  if (listing.sellerId === user.id) {
    return NextResponse.json({ error: 'নিজের পণ্যে অফার করা যাবে না' }, { status: 400 });
  }

  let [conv] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.listingId, listing.id), eq(conversations.buyerId, user.id)))
    .limit(1);

  if (!conv) {
    const [createdConv] = await db
      .insert(conversations)
      .values({
        listingId: listing.id,
        buyerId: user.id,
        sellerId: listing.sellerId,
      })
      .returning();
    conv = createdConv;
  }

  const [offer] = await db
    .insert(offers)
    .values({
      conversationId: conv.id,
      listingId: listing.id,
      buyerId: user.id,
      amount: numericAmount,
      status: 'PENDING',
    })
    .returning();

  const text = note
    ? `৳ ${numericAmount} অফার করা হয়েছে — "${String(note).trim()}"`
    : `৳ ${numericAmount} টাকা অফার করা হয়েছে`;

  await db.insert(messages).values({
    conversationId: conv.id,
    senderId: user.id,
    body: text,
    offerId: offer.id,
  });

  await db
    .update(conversations)
    .set({ lastMessageAt: new Date() })
    .where(eq(conversations.id, conv.id));

  await db.insert(notifications).values({
    userId: listing.sellerId,
    type: 'OFFER',
    titleBn: 'নতুন দামের অফার!',
    titleEn: 'New Price Offer!',
    bodyBn: `${listing.title}-এর জন্য ৳ ${numericAmount} অফার এসেছে।`,
    bodyEn: `Received ৳ ${numericAmount} offer for ${listing.title}.`,
    link: `/messages?c=${conv.id}`,
  });

  return NextResponse.json({ ok: true, offer, conversationId: conv.id }, { status: 201 });
}

export async function PATCH(req: Request) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { offerId, action, counterAmount } = await req.json();
  const [offer] = await db
    .select()
    .from(offers)
    .where(eq(offers.id, Number(offerId)))
    .limit(1);

  if (!offer) return NextResponse.json({ error: 'Offer not found' }, { status: 404 });

  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, offer.conversationId))
    .limit(1);

  if (!conv || (conv.buyerId !== user.id && conv.sellerId !== user.id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let newStatus = offer.status;
  let newCounter = offer.counterAmount;
  let msgBody = '';

  if (action === 'ACCEPT') {
    newStatus = 'ACCEPTED';
    msgBody = `অফারটি গ্রহণ করা হয়েছে (৳ ${offer.counterAmount || offer.amount})`;
  } else if (action === 'REJECT') {
    newStatus = 'REJECTED';
    msgBody = `অফারটি প্রত্যাখ্যান করা হয়েছে`;
  } else if (action === 'COUNTER') {
    const cAmt = Math.round(Number(counterAmount));
    if (!cAmt || cAmt < 10) {
      return NextResponse.json({ error: 'সঠিক কাউন্টার অফার দিন' }, { status: 400 });
    }
    newStatus = 'COUNTERED';
    newCounter = cAmt;
    msgBody = `কাউন্টার অফার: ৳ ${cAmt}`;
  } else {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  }

  const [updated] = await db
    .update(offers)
    .set({
      status: newStatus,
      counterAmount: newCounter,
      updatedAt: new Date(),
    })
    .where(eq(offers.id, offer.id))
    .returning();

  await db.insert(messages).values({
    conversationId: conv.id,
    senderId: user.id,
    body: msgBody,
    offerId: offer.id,
  });

  await db
    .update(conversations)
    .set({ lastMessageAt: new Date() })
    .where(eq(conversations.id, conv.id));

  const recipientId = conv.buyerId === user.id ? conv.sellerId : conv.buyerId;
  await db.insert(notifications).values({
    userId: recipientId,
    type: 'OFFER',
    titleBn: 'অফার আপডেট',
    titleEn: 'Offer Update',
    bodyBn: msgBody,
    bodyEn: msgBody,
    link: `/messages?c=${conv.id}`,
  });

  return NextResponse.json({ ok: true, offer: updated });
}
