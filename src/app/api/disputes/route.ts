import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth("CUSTOMER");
  if (error) return error;

  try {
    const { orderId, reason, description } = await req.json();
    if (!orderId || !reason) return NextResponse.json({ error: "orderId and reason required" }, { status: 400 });

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        store: { include: { sellerProfile: { select: { userId: true } } } },
        escrow: true,
      },
    });
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.customerId !== session!.user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const existing = await prisma.dispute.findUnique({ where: { orderId } });
    if (existing) return NextResponse.json({ error: "Dispute already exists for this order" }, { status: 409 });

    const sellerUserId = order.store?.sellerProfile?.userId;

    const dispute = await prisma.dispute.create({
      data: {
        orderId,
        raisedBy: session!.user.id,
        reason,
        description,
        status: "OPEN",
      },
    });

    if (order.escrow) {
      await prisma.escrowTransaction.update({
        where: { orderId },
        data: { status: "FROZEN" },
      });
    }

    const notifications: any[] = [
      { userId: session!.user.id, type: "DISPUTE_OPENED", title: "Dispute Submitted", body: `Your dispute for ${order.orderNumber} has been submitted.` },
    ];
    if (sellerUserId) {
      notifications.push({ userId: sellerUserId, type: "DISPUTE_OPENED", title: "New Dispute", body: `A buyer opened a dispute for order ${order.orderNumber}.` });
    }
    await prisma.notification.createMany({ data: notifications });

    return NextResponse.json({ dispute }, { status: 201 });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to create dispute" }, { status: 500 });
  }
}
