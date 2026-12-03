import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { ensureDbReady } from '@/db/bootstrap';
import {
  notifications,
  orders,
  payments,
  sellerProfiles,
  walletTransactions,
} from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  await ensureDbReady();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const orderId = Number(id);
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  const isBuyer = order.buyerId === user.id;
  const isSeller = order.sellerId === user.id;
  const isAdmin = user.role === 'ADMIN' || user.role === 'MODERATOR';

  if (!isBuyer && !isSeller && !isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { action, courierName, trackingCode } = await req.json();

  if (action === 'CONFIRM' && (isSeller || isAdmin)) {
    const [updated] = await db
      .update(orders)
      .set({ orderStatus: 'CONFIRMED', updatedAt: new Date() })
      .where(eq(orders.id, order.id))
      .returning();

    await db.insert(notifications).values({
      userId: order.buyerId,
      type: 'ORDER',
      titleBn: 'অর্ডার কনফার্ম হয়েছে',
      titleEn: 'Order Confirmed',
      bodyBn: `অর্ডার #${order.orderNumber} বিক্রেতা কনফার্ম করেছেন।`,
      bodyEn: `Order #${order.orderNumber} confirmed by seller.`,
      link: '/orders',
    });
    return NextResponse.json({ ok: true, order: updated });
  }

  if (action === 'SHIP' && (isSeller || isAdmin)) {
    const [updated] = await db
      .update(orders)
      .set({
        orderStatus: 'SHIPPED',
        courierName: courierName || 'Steadfast Courier',
        trackingCode: trackingCode || `TRK-${order.id}${Date.now().toString().slice(-4)}`,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id))
      .returning();

    await db.insert(notifications).values({
      userId: order.buyerId,
      type: 'ORDER',
      titleBn: 'পণ্য শিপ করা হয়েছে',
      titleEn: 'Order Shipped',
      bodyBn: `অর্ডার #${order.orderNumber} কুরিয়ারে পাঠানো হয়েছে।`,
      bodyEn: `Order #${order.orderNumber} has been shipped.`,
      link: '/orders',
    });
    return NextResponse.json({ ok: true, order: updated });
  }

  if (action === 'DELIVER' && (isSeller || isAdmin)) {
    const [updated] = await db
      .update(orders)
      .set({ orderStatus: 'DELIVERED', updatedAt: new Date() })
      .where(eq(orders.id, order.id))
      .returning();

    await db.insert(notifications).values({
      userId: order.buyerId,
      type: 'ORDER',
      titleBn: 'পণ্য ডেলিভারি হয়েছে',
      titleEn: 'Order Delivered',
      bodyBn: `পণ্য বুঝে পেলে অর্ডার #${order.orderNumber} কনফার্ম করুন।`,
      bodyEn: `Please confirm receipt for order #${order.orderNumber}.`,
      link: '/orders',
    });
    return NextResponse.json({ ok: true, order: updated });
  }

  if (action === 'COMPLETE' && (isBuyer || isAdmin)) {
    if (order.orderStatus === 'COMPLETED') {
      return NextResponse.json({ ok: true, order });
    }

    const [updated] = await db
      .update(orders)
      .set({
        orderStatus: 'COMPLETED',
        paymentStatus: 'PAID',
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id))
      .returning();

    const [sp] = await db
      .select()
      .from(sellerProfiles)
      .where(eq(sellerProfiles.userId, order.sellerId))
      .limit(1);

    if (order.isEscrow && order.paymentStatus === 'ESCROW_HELD') {
      const net = order.subtotal - order.commissionAmount;
      if (sp) {
        await db
          .update(sellerProfiles)
          .set({
            escrowBalance: Math.max(0, sp.escrowBalance - order.subtotal),
            walletBalance: sp.walletBalance + net,
            totalSales: sp.totalSales + 1,
          })
          .where(eq(sellerProfiles.id, sp.id));
      }
      await db.insert(walletTransactions).values([
        {
          sellerId: order.sellerId,
          orderId: order.id,
          amount: order.subtotal,
          type: 'ESCROW_RELEASE',
          description: `Escrow released for Order #${order.orderNumber}`,
        },
        {
          sellerId: order.sellerId,
          orderId: order.id,
          amount: -order.commissionAmount,
          type: 'COMMISSION_DEBIT',
          description: `Commission deducted for Order #${order.orderNumber}`,
        },
      ]);
      await db
        .update(payments)
        .set({ status: 'COMPLETED' })
        .where(eq(payments.orderId, order.id));
    } else if (order.paymentMethod === 'COD') {
      if (sp) {
        await db
          .update(sellerProfiles)
          .set({ totalSales: sp.totalSales + 1 })
          .where(eq(sellerProfiles.id, sp.id));
      }
      await db
        .update(payments)
        .set({ status: 'COMPLETED' })
        .where(eq(payments.orderId, order.id));
    }

    await db.insert(notifications).values({
      userId: order.sellerId,
      type: 'ORDER',
      titleBn: 'অর্ডার সম্পন্ন ও পেমেন্ট রিলিজ হয়েছে',
      titleEn: 'Order Completed & Payment Released',
      bodyBn: `অর্ডার #${order.orderNumber} ক্রেতা কনফার্ম করেছেন।`,
      bodyEn: `Order #${order.orderNumber} confirmed by buyer.`,
      link: '/dashboard',
    });

    return NextResponse.json({ ok: true, order: updated });
  }

  if (action === 'CANCEL' && (isBuyer || isSeller || isAdmin)) {
    const canCancel = ['PENDING', 'CONFIRMED'].includes(order.orderStatus) || isAdmin;
    if (!canCancel) {
      return NextResponse.json({ error: 'এই অবস্থায় অর্ডার বাতিল করা যাবে না' }, { status: 400 });
    }

    const wasEscrow = order.paymentStatus === 'ESCROW_HELD';
    const [updated] = await db
      .update(orders)
      .set({
        orderStatus: 'CANCELLED',
        paymentStatus: wasEscrow ? 'REFUNDED' : order.paymentStatus,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id))
      .returning();

    if (wasEscrow) {
      const [sp] = await db
        .select()
        .from(sellerProfiles)
        .where(eq(sellerProfiles.userId, order.sellerId))
        .limit(1);
      if (sp) {
        await db
          .update(sellerProfiles)
          .set({ escrowBalance: Math.max(0, sp.escrowBalance - order.subtotal) })
          .where(eq(sellerProfiles.id, sp.id));
      }
      await db
        .update(payments)
        .set({ status: 'REFUNDED' })
        .where(eq(payments.orderId, order.id));
    }

    return NextResponse.json({ ok: true, order: updated });
  }

  return NextResponse.json({ error: 'Invalid order action' }, { status: 400 });
}
