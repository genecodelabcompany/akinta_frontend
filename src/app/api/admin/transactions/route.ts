import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(req: NextRequest) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? "ALL";

  try {
    let transactions: any[] = [];

    if (type === "ALL" || type === "COMMISSION") {
      const commissions = await prisma.commissionTransaction.findMany({
        orderBy: { createdAt: "desc" },
        take: type === "ALL" ? 30 : 100,
      });
      transactions.push(...commissions.map((c) => ({
        id: c.id, type: "COMMISSION", description: `Commission on order`,
        amount: c.commissionAmount, direction: "CREDIT", createdAt: c.createdAt,
      })));
    }

    if (type === "ALL" || type === "WITHDRAWAL") {
      const withdrawals = await prisma.withdrawal.findMany({
        include: { wallet: { include: { user: { select: { email: true } } } } },
        orderBy: { createdAt: "desc" },
        take: type === "ALL" ? 30 : 100,
      });
      transactions.push(...withdrawals.map((w) => ({
        id: w.id, type: "WITHDRAWAL", description: `Withdrawal to ${w.bankName ?? w.momoNumber ?? "account"}`,
        user: w.wallet?.user, amount: w.amount, direction: "DEBIT", status: w.status, createdAt: w.createdAt,
      })));
    }

    if (type === "ALL" || type === "WALLET") {
      const walletTxs = await prisma.walletTransaction.findMany({
        include: { wallet: { include: { user: { select: { email: true } } } } },
        orderBy: { createdAt: "desc" },
        take: type === "ALL" ? 30 : 100,
      });
      transactions.push(...walletTxs.map((w) => ({
        id: w.id, type: "WALLET", description: w.description ?? "Wallet transaction",
        user: w.wallet?.user, amount: w.amount, direction: w.type === "CREDIT" ? "CREDIT" : "DEBIT",
        createdAt: w.createdAt,
      })));
    }

    transactions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    transactions = transactions.slice(0, 100);

    return NextResponse.json({ transactions });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
