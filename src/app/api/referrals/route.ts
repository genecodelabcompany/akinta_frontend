import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { getUserReferralCode } from "@/lib/referral/engine";

export async function GET(_: NextRequest) {
  const { error, session } = await requireAuth();
  if (error) return error;

  try {
    const code = await getUserReferralCode(session!.user.id);

    const transactions = await prisma.referralTransaction.findMany({
      where: { referrerId: session!.user.id },
      include: { referee: { select: { firstName: true, lastName: true } } },
      orderBy: { createdAt: "desc" },
    });

    const stats = {
      total: transactions.length,
      earned: transactions.filter((t) => t.status === "AWARDED").reduce((sum, t) => sum + Number(t.rewardAmount), 0),
      pending: transactions.filter((t) => t.status === "PENDING").reduce((sum, t) => sum + Number(t.rewardAmount), 0),
    };

    return NextResponse.json({ code, transactions, stats });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
