import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { verifyWebhookSignature } from "@/lib/paystack/client";
import { calculateCommission, recordCommission } from "@/lib/commission/engine";
import { createEscrowHold } from "@/lib/escrow/engine";
import { sendOrderConfirmation, sendPaymentReceipt } from "@/lib/email/client";

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const signature = req.headers.get("x-paystack-signature") ?? "";

    if (!verifyWebhookSignature(body, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(body);
    const { event: eventType, data } = event;

    await prisma.auditLog.create({
      data: { action: `WEBHOOK_${eventType}`, resource: "Payment", resourceId: data?.reference, newData: { reference: data?.reference, status: data?.status } },
    });

    if (eventType === "charge.success") {
      const payment = await prisma.payment.findUnique({
        where: { paystackReference: data.reference },
        include: { order: { include: { store: { include: { sellerProfile: true } }, customer: true, items: true } } },
      });

      if (!payment || payment.status === "SUCCESS") return NextResponse.json({ received: true });

      const order = payment.order;

      // Calculate commission
      const commission = await calculateCommission({
        orderAmount: Number(order.subtotal),
        categoryId: order.items[0]?.productId,
        sellerId: order.store.sellerProfile.userId,
      });

      // Update payment status
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "SUCCESS", paystackId: data.id, channel: data.channel, paidAt: new Date() },
      });

      // Update order status
      await prisma.order.update({ where: { id: order.id }, data: { status: "CONFIRMED", confirmedAt: new Date() } });

      // Record commission
      await recordCommission({ paymentId: payment.id, orderId: order.id, sellerId: order.store.sellerProfile.userId, calculation: commission });

      // Create fee breakdown
      await prisma.feeBreakdown.create({
        data: {
          paymentId: payment.id,
          subtotal: order.subtotal,
          deliveryFee: order.deliveryFee,
          escrowFee: order.escrowFee,
          platformCommission: commission.commissionAmount,
          referralReward: 0,
          deliveryMargin: 0,
          sellerPayout: commission.sellerPayout,
          total: order.total,
        },
      });

      // Create escrow hold
      await createEscrowHold({
        orderId: order.id,
        sellerId: order.store.sellerProfile.userId,
        customerId: order.customerId,
        amount: commission.sellerPayout,
        platformFee: commission.commissionAmount,
      });

      // Notifications
      await Promise.allSettled([
        sendOrderConfirmation(order.customer.email, {
          orderNumber: order.orderNumber,
          customerName: `${order.customer.firstName} ${order.customer.lastName}`,
          total: order.total,
          status: "CONFIRMED",
          id: order.id,
        }),
        sendPaymentReceipt(order.customer.email, { amount: payment.amount, reference: payment.paystackReference }),
        prisma.notification.create({
          data: {
            userId: order.customerId,
            type: "PAYMENT_SUCCESS",
            title: "Payment Confirmed!",
            body: `Your payment of GHS ${order.total} for order #${order.orderNumber} was successful. Funds are held in escrow.`,
            metadata: { orderId: order.id },
          },
        }),
        prisma.notification.create({
          data: {
            userId: order.store.sellerProfile.userId,
            type: "ORDER_PAID",
            title: "Order Paid",
            body: `Order #${order.orderNumber} has been paid. Payout: GHS ${commission.sellerPayout.toFixed(2)} (after commission).`,
            metadata: { orderId: order.id },
          },
        }),
      ]);
    }

    if (eventType === "charge.failed") {
      await prisma.payment.updateMany({
        where: { paystackReference: data.reference },
        data: { status: "FAILED", failureReason: data.gateway_response },
      });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[PAYSTACK WEBHOOK ERROR]", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
