import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const seller = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!seller) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [transactions, total30d, totalAllTime] = await Promise.all([
      prisma.commissionTransaction.findMany({
        where: { sellerId: seller.id },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.commissionTransaction.aggregate({
        where: { sellerId: seller.id, createdAt: { gte: thirtyDaysAgo } },
        _sum: { commissionAmount: true, orderAmount: true },
      }),
      prisma.commissionTransaction.aggregate({
        where: { sellerId: seller.id },
        _sum: { commissionAmount: true },
      }),
    ]);

    const gmv30d = Number(total30d._sum.orderAmount ?? 0);
    const comm30d = Number(total30d._sum.commissionAmount ?? 0);

    return NextResponse.json({
      transactions,
      summary: {
        total30d: comm30d,
        totalAllTime: Number(totalAllTime._sum.commissionAmount ?? 0),
        effectiveRate: gmv30d > 0 ? (comm30d / gmv30d) * 100 : 0,
      },
    });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
