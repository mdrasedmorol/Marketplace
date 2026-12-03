import { NextResponse } from 'next/server';
import { and, count, eq, isNull, ne, or } from 'drizzle-orm';
import { db } from '@/db';
import { getCurrentUser } from '@/lib/auth';
import { cartItems, conversations, favorites, messages, notifications } from '@/db/schema';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({
        user: null,
        unreadMessages: 0,
        unreadNotifications: 0,
        cartCount: 0,
        favoriteIds: [],
      });
    }

    const [cartRow] = await db
      .select({ total: count() })
      .from(cartItems)
      .where(eq(cartItems.userId, user.id));

    const [notifRow] = await db
      .select({ total: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));

    const userConvs = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(or(eq(conversations.buyerId, user.id), eq(conversations.sellerId, user.id)));

    let unreadMessages = 0;
    if (userConvs.length > 0) {
      const convIds = userConvs.map((c) => c.id);
      const unreadMsgs = await db
        .select({ conversationId: messages.conversationId })
        .from(messages)
        .where(and(ne(messages.senderId, user.id), isNull(messages.readAt)));
      unreadMessages = unreadMsgs.filter((m) => convIds.includes(m.conversationId)).length;
    }

    const favs = await db
      .select({ listingId: favorites.listingId })
      .from(favorites)
      .where(eq(favorites.userId, user.id));

    return NextResponse.json({
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        division: user.division,
        district: user.district,
        area: user.area,
        role: user.role,
        status: user.status,
        phoneVerifiedAt: user.phoneVerifiedAt,
        sellerProfile: user.sellerProfile,
      },
      unreadMessages,
      unreadNotifications: notifRow?.total ?? 0,
      cartCount: cartRow?.total ?? 0,
      favoriteIds: favs.map((f) => f.listingId),
    });
  } catch (err) {
    console.error('GET /api/auth/me error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
