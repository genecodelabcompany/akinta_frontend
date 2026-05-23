import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { releaseEscrow, refundEscrow } from "@/lib/escrow/engine";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    const { action, resolution } = await req.json();

    const dispute = await prisma.dispute.findUnique({
      where: { id: params.id },
      include: { order: { include: { escrow: true, payment: true } } },
    });
    if (!dispute) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let newStatus: "RESOLVED_CUSTOMER" | "RESOLVED_SELLER" | "CLOSED" = "RESOLVED_CUSTOMER";

    if (action === "RESOLVE_BUYER") {
      newStatus = "RESOLVED_CUSTOMER";
      if (dispute.order) {
        await refundEscrow({ orderId: dispute.order.id, adminId: session!.user.id, reason: `Admin resolved: favor buyer. ${resolution}` });
      }
    } else if (action === "RESOLVE_SELLER") {
      newStatus = "RESOLVED_SELLER";
      if (dispute.order) {
        await releaseEscrow({ orderId: dispute.order.id, releasedBy: session!.user.id, reason: `Admin resolved: favor seller. ${resolution}` });
      }
    } else if (action === "CLOSE") {
      newStatus = "CLOSED";
    }

    const updated = await prisma.dispute.update({
      where: { id: params.id },
      data: {
        status: newStatus,
        resolution: resolution ?? undefined,
        resolvedAt: new Date(),
        resolvedBy: session!.user.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session!.user.id,
        action: `DISPUTE_${action}`,
        resource: "Dispute",
        resourceId: params.id,
        newData: { resolution, action },
      },
    });

    return NextResponse.json({ dispute: updated });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
