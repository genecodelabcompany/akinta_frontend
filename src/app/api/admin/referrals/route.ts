import { NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET() {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    const [transactions, codes] = await Promise.all([
      prisma.referralTransaction.findMany({
        include: {
          referrer: { select: { firstName: true, lastName: true, email: true } },
          referee: { select: { firstName: true, lastName: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.referralCode.findMany({
        include: { user: { select: { firstName: true, lastName: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    const total = transactions.length;
    const totalAwarded = transactions.filter((t) => t.status === "AWARDED").reduce((s, t) => s + Number(t.rewardAmount), 0);
    const totalPending = transactions.filter((t) => t.status === "PENDING").reduce((s, t) => s + Number(t.rewardAmount), 0);

    return NextResponse.json({ transactions, codes, summary: { total, totalAwarded, totalPending } });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
