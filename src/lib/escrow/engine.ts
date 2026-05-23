import prisma from "@/lib/db/client";
import { nanoid } from "nanoid";
import { calculateCommission } from "@/lib/commission/engine";
import { creditWallet } from "@/lib/wallet/engine";

export async function createEscrowHold(params: {
  orderId: string;
  sellerId: string;
  customerId: string;
  amount: number;
  platformFee: number;
}) {
  const sellerAmount = params.amount - params.platformFee;

  const escrow = await prisma.escrowTransaction.create({
    data: {
      orderId: params.orderId,
      sellerId: params.sellerId,
      customerId: params.customerId,
      amount: params.amount,
      platformFee: params.platformFee,
      sellerAmount,
      status: "HELD",
    },
  });

  await prisma.auditLog.create({
    data: {
      action: "ESCROW_HOLD_CREATED",
      resource: "EscrowTransaction",
      resourceId: escrow.id,
      newData: { orderId: params.orderId, amount: params.amount, status: "HELD" },
    },
  });

  return escrow;
}

export async function releaseEscrow(params: {
  orderId: string;
  releasedBy: string;
  reason?: string;
}) {
  const escrow = await prisma.escrowTransaction.findUnique({
    where: { orderId: params.orderId },
    include: { order: { include: { store: { include: { sellerProfile: true } } } } },
  });

  if (!escrow || escrow.status !== "HELD") {
    throw new Error("Escrow not found or not in HELD state");
  }

  // Credit seller wallet
  const sellerId = escrow.order.store.sellerProfile.userId;
  await creditWallet({
    userId: sellerId,
    amount: Number(escrow.sellerAmount),
    reference: `ESC_REL_${nanoid(8)}`,
    description: `Escrow release for order ${escrow.orderId}`,
    type: "SELLER",
  });

  // Update escrow status
  const updated = await prisma.escrowTransaction.update({
    where: { id: escrow.id },
    data: {
      status: "RELEASED",
      releasedAt: new Date(),
      releasedBy: params.releasedBy,
      releaseReason: params.reason ?? "Delivery confirmed",
    },
  });

  await prisma.auditLog.create({
    data: {
      action: "ESCROW_RELEASED",
      resource: "EscrowTransaction",
      resourceId: escrow.id,
      newData: { amount: escrow.sellerAmount, sellerId, reason: params.reason },
    },
  });

  return updated;
}

export async function freezeEscrow(escrowId: string, adminId: string, reason: string) {
  const updated = await prisma.escrowTransaction.update({
    where: { id: escrowId },
    data: { status: "FROZEN" },
  });

  await prisma.auditLog.create({
    data: {
      userId: adminId,
      action: "ESCROW_FROZEN",
      resource: "EscrowTransaction",
      resourceId: escrowId,
      newData: { reason },
    },
  });

  return updated;
}

export async function refundEscrow(params: {
  orderId: string;
  adminId: string;
  reason: string;
}) {
  const escrow = await prisma.escrowTransaction.findUnique({
    where: { orderId: params.orderId },
    include: { order: true },
  });

  if (!escrow) throw new Error("Escrow not found");

  await creditWallet({
    userId: escrow.customerId,
    amount: Number(escrow.amount),
    reference: `ESC_REF_${nanoid(8)}`,
    description: `Refund for order ${escrow.orderId}`,
    type: "CUSTOMER",
  });

  const updated = await prisma.escrowTransaction.update({
    where: { id: escrow.id },
    data: {
      status: "REFUNDED",
      releasedAt: new Date(),
      releasedBy: params.adminId,
      releaseReason: params.reason,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: params.adminId,
      action: "ESCROW_REFUNDED",
      resource: "EscrowTransaction",
      resourceId: escrow.id,
      newData: { amount: escrow.amount, customerId: escrow.customerId, reason: params.reason },
    },
  });

  return updated;
}
