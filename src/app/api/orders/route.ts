import { NextResponse } from 'next/server';
import { desc, eq, inArray, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import {
  cartItems,
  categories,
  listingImages,
  listings,
  listingVariants,
  notifications,
  orderItems,
  orders,
  payments,
  reviews,
  sellerProfiles,
  users,
  walletTransactions,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { getDeliveryCharge } from '@/lib/locations';

export async function GET() {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const orderRows = await db
    .select()
    .from(orders)
    .where(or(eq(orders.buyerId, user.id), eq(orders.sellerId, user.id)))
    .orderBy(desc(orders.createdAt));

  if (orderRows.length === 0) return NextResponse.json({ orders: [] });

  const orderIds = orderRows.map((o) => o.id);
  const itemRows = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds));

  const reviewRows = await db
    .select()
    .from(reviews)
    .where(inArray(reviews.orderId, orderIds));

  const userIds = Array.from(new Set(orderRows.flatMap((o) => [o.buyerId, o.sellerId])));
  const userRows = await db.select().from(users).where(inArray(users.id, userIds));
  const userMap = new Map(userRows.map((u) => [u.id, u]));

  const spRows = await db
    .select()
    .from(sellerProfiles)
    .where(inArray(sellerProfiles.userId, userIds));
  const spMap = new Map(spRows.map((s) => [s.userId, s]));

  const hydrated = orderRows.map((o) => ({
    ...o,
    items: itemRows.filter((i) => i.orderId === o.id),
    buyerName: userMap.get(o.buyerId)?.name || 'Buyer',
    sellerName: spMap.get(o.sellerId)?.shopName || userMap.get(o.sellerId)?.name || 'Seller',
    hasReviewed: reviewRows.some((r) => r.orderId === o.id && r.reviewerId === user.id),
  }));

  return NextResponse.json({ orders: hydrated });
}

const checkoutSchema = z.object({
  paymentMethod: z.enum(['COD', 'BKASH', 'NAGAD', 'CARD']),
  isEscrow: z.boolean().default(true),
  shippingAddress: z.object({
    recipientName: z.string().trim().min(2),
    phone: z.string().trim().min(10),
    division: z.string().trim().min(2),
    district: z.string().trim().min(2),
    area: z.string().trim().min(2),
    details: z.string().trim().min(4),
  }),
});

export async function POST(req: Request) {
  try {
    await ensureDbReady();
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'লগইন করুন' }, { status: 401 });

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'সঠিক ডেলিভারি ঠিকানা ও পেমেন্ট তথ্য দিন' }, { status: 400 });
    }

    const { paymentMethod, isEscrow, shippingAddress } = parsed.data;
    const cartRows = await db
      .select()
      .from(cartItems)
      .where(eq(cartItems.userId, user.id));

    if (cartRows.length === 0) {
      return NextResponse.json({ error: 'আপনার কার্ট খালি' }, { status: 400 });
    }

    const allCats = await db.select().from(categories);
    const catMap = new Map(allCats.map((c) => [c.id, c]));

    // Group cart items by sellerId (Multi-seller sub-orders)
    type CartGroupItem = {
      listing: typeof listings.$inferSelect;
      variant: typeof listingVariants.$inferSelect | null;
      imageUrl: string;
      quantity: number;
      unitPrice: number;
      commissionRate: number;
    };

    const groupedBySeller = new Map<number, CartGroupItem[]>();

    for (const c of cartRows) {
      const [listing] = await db
        .select()
        .from(listings)
        .where(eq(listings.id, c.listingId))
        .limit(1);
      if (!listing || listing.status !== 'ACTIVE') continue;

      let variant: typeof listingVariants.$inferSelect | null = null;
      if (c.variantId) {
        const [v] = await db
          .select()
          .from(listingVariants)
          .where(eq(listingVariants.id, c.variantId))
          .limit(1);
        variant = v || null;
      }

      const [img] = await db
        .select()
        .from(listingImages)
        .where(eq(listingImages.listingId, listing.id))
        .limit(1);

      const unitPrice = variant ? variant.price : listing.price;
      const cat = catMap.get(listing.categoryId);
      const commissionRate = cat?.commissionRate ?? 5;

      const arr = groupedBySeller.get(listing.sellerId) || [];
      arr.push({
        listing,
        variant,
        imageUrl: img?.url || '/demo/iphone14-1.svg',
        quantity: c.quantity,
        unitPrice,
        commissionRate,
      });
      groupedBySeller.set(listing.sellerId, arr);
    }

    if (groupedBySeller.size === 0) {
      return NextResponse.json({ error: 'কোনো সক্রিয় পণ্য কার্টে নেই' }, { status: 400 });
    }

    const deliveryCharge = getDeliveryCharge(shippingAddress.district);
    const createdOrders = [];

    for (const [sellerId, items] of groupedBySeller.entries()) {
      const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
      const commissionAmount = Math.round(
        items.reduce((sum, i) => sum + (i.unitPrice * i.quantity * i.commissionRate) / 100, 0)
      );
      const totalAmount = subtotal + deliveryCharge;
      const useEscrow = paymentMethod !== 'COD' && isEscrow;
      const paymentStatus =
        paymentMethod === 'COD' ? 'UNPAID' : useEscrow ? 'ESCROW_HELD' : 'PAID';

      const orderNumber = `HB-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

      const [createdOrder] = await db
        .insert(orders)
        .values({
          orderNumber,
          buyerId: user.id,
          sellerId,
          subtotal,
          deliveryCharge,
          commissionAmount,
          totalAmount,
          paymentMethod,
          paymentStatus,
          isEscrow: useEscrow,
          orderStatus: 'PENDING',
          shippingAddress,
        })
        .returning();

      for (const item of items) {
        const variantLabel = item.variant
          ? Object.entries(item.variant.options)
              .map(([k, v]) => `${k}: ${v}`)
              .join(', ')
          : null;

        await db.insert(orderItems).values({
          orderId: createdOrder.id,
          listingId: item.listing.id,
          variantId: item.variant?.id ?? null,
          titleSnapshot: item.listing.title,
          variantLabel,
          imageUrl: item.imageUrl,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
        });

        // Decrement stock
        if (item.variant) {
          const nextStock = Math.max(0, item.variant.stock - item.quantity);
          await db
            .update(listingVariants)
            .set({ stock: nextStock })
            .where(eq(listingVariants.id, item.variant.id));
        }
        const nextQty = Math.max(0, item.listing.quantity - item.quantity);
        await db
          .update(listings)
          .set({
            quantity: nextQty,
            status: nextQty === 0 ? 'SOLD' : item.listing.status,
          })
          .where(eq(listings.id, item.listing.id));
      }

      await db.insert(payments).values({
        orderId: createdOrder.id,
        method: paymentMethod,
        gatewayRef: `${paymentMethod}-${Date.now().toString().slice(-6)}`,
        amount: totalAmount,
        status: paymentMethod === 'COD' ? 'PENDING' : useEscrow ? 'HELD' : 'COMPLETED',
      });

      const [sp] = await db
        .select()
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, sellerId))
        .limit(1);

      if (useEscrow) {
        if (sp) {
          await db
            .update(sellerProfiles)
            .set({ escrowBalance: sp.escrowBalance + subtotal })
            .where(eq(sellerProfiles.id, sp.id));
        }
        await db.insert(walletTransactions).values({
          sellerId,
          orderId: createdOrder.id,
          amount: subtotal,
          type: 'ESCROW_HOLD',
          description: `Order #${orderNumber} held in Escrow until buyer confirms delivery`,
        });
      } else if (paymentStatus === 'PAID') {
        const net = subtotal - commissionAmount;
        if (sp) {
          await db
            .update(sellerProfiles)
            .set({
              walletBalance: sp.walletBalance + net,
              totalSales: sp.totalSales + 1,
            })
            .where(eq(sellerProfiles.id, sp.id));
        }
        await db.insert(walletTransactions).values([
          {
            sellerId,
            orderId: createdOrder.id,
            amount: subtotal,
            type: 'SALE_CREDIT',
            description: `Direct payment for Order #${orderNumber}`,
          },
          {
            sellerId,
            orderId: createdOrder.id,
            amount: -commissionAmount,
            type: 'COMMISSION_DEBIT',
            description: `Platform commission for Order #${orderNumber}`,
          },
        ]);
      }

      await db.insert(notifications).values({
        userId: sellerId,
        type: 'ORDER',
        titleBn: 'নতুন অর্ডার এসেছে!',
        titleEn: 'New Order Received!',
        bodyBn: `অর্ডার #${orderNumber} (মোট ৳ ${totalAmount}) কনফার্ম করুন।`,
        bodyEn: `New order #${orderNumber} (Total ৳ ${totalAmount}).`,
        link: '/dashboard',
      });

      createdOrders.push(createdOrder);
    }

    // Clear user's cart
    await db.delete(cartItems).where(eq(cartItems.userId, user.id));

    return NextResponse.json({ ok: true, orders: createdOrders }, { status: 201 });
  } catch (err) {
    console.error('POST /api/orders error:', err);
    return NextResponse.json({ error: 'অর্ডার তৈরি করতে সমস্যা হয়েছে' }, { status: 500 });
  }
}
