import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { debitWallet, getWalletBalance } from "@/lib/wallet/engine";
import { initializePayment } from "@/lib/paystack/client";
import { generateReference } from "@/lib/utils/helpers";

export async function GET(req: NextRequest) {
  const { error, session } = await requireAuth();
  if (error) return error;

  try {
    const wallet = await getWalletBalance(session!.user.id);
    const recentTx = await prisma.walletTransaction.findMany({
      where: { wallet: { userId: session!.user.id } },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    const withdrawals = await prisma.withdrawal.findMany({
      where: { wallet: { userId: session!.user.id } },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    return NextResponse.json({ wallet, transactions: recentTx, withdrawals });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch wallet" }, { status: 500 });
  }
}

const withdrawSchema = z.object({
  amount: z.number().positive(),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  accountName: z.string().optional(),
  momoNumber: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");

    if (action === "withdraw") {
      const data = withdrawSchema.parse(await req.json());
      const wallet = await prisma.wallet.findUnique({ where: { userId: session!.user.id } });
      if (!wallet) return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
      if (Number(wallet.balance) < data.amount) return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
      if (data.amount < 10) return NextResponse.json({ error: "Minimum withdrawal is GHS 10" }, { status: 400 });

      const fee = data.amount * 0.015; // 1.5% withdrawal fee
      const netAmount = data.amount - fee;

      await debitWallet({ userId: session!.user.id, amount: data.amount, reference: generateReference("WD"), description: "Withdrawal request" });

      const withdrawal = await prisma.withdrawal.create({
        data: {
          walletId: wallet.id,
          amount: data.amount,
          fee,
          netAmount,
          status: "PENDING",
          bankName: data.bankName,
          accountNumber: data.accountNumber,
          accountName: data.accountName,
          momoNumber: data.momoNumber,
        },
      });

      return NextResponse.json({ withdrawal });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err: any) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    return NextResponse.json({ error: err.message ?? "Wallet operation failed" }, { status: 500 });
  }
}
