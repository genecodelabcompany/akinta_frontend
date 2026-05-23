import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const seller = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!seller) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const transactions = await prisma.escrowTransaction.findMany({
      where: { sellerId: seller.id },
      include: { order: { select: { orderNumber: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const summary = await prisma.escrowTransaction.groupBy({
      by: ["status"],
      where: { sellerId: seller.id },
      _sum: { amount: true },
    });

    const summaryMap = summary.reduce((acc: any, s) => {
      acc[s.status.toLowerCase()] = Number(s._sum.amount ?? 0);
      return acc;
    }, {});

    return NextResponse.json({ transactions, summary: summaryMap });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
