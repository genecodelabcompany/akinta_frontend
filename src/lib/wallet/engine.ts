import prisma from "@/lib/db/client";
import { nanoid } from "nanoid";

type WalletTypeInput = "CUSTOMER" | "SELLER" | "REFERRAL" | "PLATFORM" | "ESCROW";

export async function getOrCreateWallet(userId: string, type: WalletTypeInput = "CUSTOMER") {
  let wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) {
    wallet = await prisma.wallet.create({
      data: { userId, type, balance: 0, currency: "GHS" },
    });
  }
  return wallet;
}

export async function creditWallet(params: {
  userId: string;
  amount: number;
  reference?: string;
  description?: string;
  type?: WalletTypeInput;
  metadata?: any;
}) {
  const wallet = await getOrCreateWallet(params.userId, params.type ?? "CUSTOMER");

  if (wallet.isFrozen) throw new Error("Wallet is frozen");

  const newBalance = Number(wallet.balance) + params.amount;

  const [updatedWallet, tx] = await prisma.$transaction([
    prisma.wallet.update({
      where: { id: wallet.id },
      data: { balance: newBalance },
    }),
    prisma.walletTransaction.create({
      data: {
        walletId: wallet.id,
        type: "CREDIT",
        amount: params.amount,
        balance: newBalance,
        reference: params.reference ?? `CR_${nanoid(10)}`,
        description: params.description,
        metadata: params.metadata,
      },
    }),
  ]);

  return { wallet: updatedWallet, transaction: tx };
}

export async function debitWallet(params: {
  userId: string;
  amount: number;
  reference?: string;
  description?: string;
  metadata?: any;
}) {
  const wallet = await prisma.wallet.findUnique({ where: { userId: params.userId } });
  if (!wallet) throw new Error("Wallet not found");
  if (wallet.isFrozen) throw new Error("Wallet is frozen");
  if (Number(wallet.balance) < params.amount) throw new Error("Insufficient balance");

  const newBalance = Number(wallet.balance) - params.amount;

  const [updatedWallet, tx] = await prisma.$transaction([
    prisma.wallet.update({
      where: { id: wallet.id },
      data: { balance: newBalance },
    }),
    prisma.walletTransaction.create({
      data: {
        walletId: wallet.id,
        type: "DEBIT",
        amount: params.amount,
        balance: newBalance,
        reference: params.reference ?? `DB_${nanoid(10)}`,
        description: params.description,
        metadata: params.metadata,
      },
    }),
  ]);

  return { wallet: updatedWallet, transaction: tx };
}

export async function holdFunds(params: {
  userId: string;
  amount: number;
  reference?: string;
  description?: string;
}) {
  const wallet = await prisma.wallet.findUnique({ where: { userId: params.userId } });
  if (!wallet) throw new Error("Wallet not found");
  if (Number(wallet.balance) < params.amount) throw new Error("Insufficient balance");

  const newBalance = Number(wallet.balance) - params.amount;
  const newPending = Number(wallet.pendingBalance) + params.amount;

  await prisma.wallet.update({
    where: { id: wallet.id },
    data: { balance: newBalance, pendingBalance: newPending },
  });

  return { balance: newBalance, pendingBalance: newPending };
}

export async function getWalletBalance(userId: string) {
  const wallet = await prisma.wallet.findUnique({
    where: { userId },
    include: {
      transactions: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });
  return wallet;
}

export async function freezeWallet(userId: string, adminId: string, reason: string) {
  const wallet = await prisma.wallet.update({
    where: { userId },
    data: { isFrozen: true },
  });

  await prisma.auditLog.create({
    data: {
      userId: adminId,
      action: "WALLET_FROZEN",
      resource: "Wallet",
      resourceId: wallet.id,
      newData: { targetUserId: userId, reason },
    },
  });

  return wallet;
}

export async function unfreezeWallet(userId: string, adminId: string) {
  const wallet = await prisma.wallet.update({
    where: { userId },
    data: { isFrozen: false },
  });

  await prisma.auditLog.create({
    data: {
      userId: adminId,
      action: "WALLET_UNFROZEN",
      resource: "Wallet",
      resourceId: wallet.id,
      newData: { targetUserId: userId },
    },
  });

  return wallet;
}
