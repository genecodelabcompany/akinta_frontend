import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { creditWallet } from "@/lib/wallet/engine";

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth("LOGISTICS");
  if (error) return error;

  try {
    const partner = await prisma.logisticsProfile.findUnique({ where: { userId: session!.user.id } });
    const job = await prisma.deliveryJob.findUnique({
      where: { id: params.id },
      include: {
        shipment: {
          include: {
            order: {
              include: {
                customer: { select: { firstName: true, lastName: true, phone: true } },
                items: { include: { product: { select: { name: true } } } },
              },
            },
          },
        },
      },
    });

    if (!job || job.partnerId !== partner?.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({ job });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth("LOGISTICS");
  if (error) return error;

  try {
    const { action } = await req.json();

    const partner = await prisma.logisticsProfile.findUnique({ where: { userId: session!.user.id } });
    if (!partner) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const job = await prisma.deliveryJob.findUnique({
      where: { id: params.id },
      include: { shipment: { include: { order: true } } },
    });
    if (!job || job.partnerId !== partner.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const statusMap: Record<string, { job: string; shipment: string; order?: string }> = {
      ACCEPT: { job: "ACCEPTED", shipment: "PICKED_UP" },
      PICKUP: { job: "IN_TRANSIT", shipment: "IN_TRANSIT" },
      DELIVER: { job: "DELIVERED", shipment: "DELIVERED", order: "DELIVERED" },
      FAIL: { job: "FAILED", shipment: "FAILED" },
    };

    const transition = statusMap[action];
    if (!transition) return NextResponse.json({ error: "Invalid action" }, { status: 400 });

    await prisma.$transaction(async (tx) => {
      await tx.deliveryJob.update({ where: { id: params.id }, data: { status: transition.job as any, ...(action === "DELIVER" ? { deliveredAt: new Date() } : {}) } });
      await tx.shipment.update({ where: { id: job.shipmentId }, data: { status: transition.shipment as any } });
      if (transition.order) {
        await tx.order.update({ where: { id: job.shipment.orderId }, data: { status: transition.order as any } });
      }

      if (action === "DELIVER" && job.partnerEarnings) {
        await creditWallet({ userId: session!.user.id, amount: Number(job.partnerEarnings), type: "SELLER", description: `Delivery earnings for job ${job.id}`, reference: params.id });
        await tx.logisticsProfile.update({
          where: { id: partner.id },
          data: { completedJobs: { increment: 1 }, totalEarnings: { increment: Number(job.partnerEarnings) } },
        });

        const notifUserId = job.shipment.order.customerId;
        await tx.notification.create({
          data: { userId: notifUserId, type: "ORDER_DELIVERED", title: "Order Delivered!", body: `Your order ${job.shipment.order.orderNumber} has been delivered.` },
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
