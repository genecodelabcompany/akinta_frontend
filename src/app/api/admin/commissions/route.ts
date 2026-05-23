import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [agg30d, totalAgg, byMonth] = await Promise.all([
      prisma.commissionTransaction.aggregate({
        where: { createdAt: { gte: thirtyDaysAgo } },
        _sum: { commissionAmount: true },
        _count: { id: true },
      }),
      prisma.commissionTransaction.aggregate({ _sum: { commissionAmount: true } }),
      prisma.$queryRaw<{ month: string; revenue: number }[]>`
        SELECT TO_CHAR(DATE_TRUNC('month', ct."createdAt"), 'Mon YY') as month,
               SUM(ct."commissionAmount")::float as revenue
        FROM "CommissionTransaction" ct
        WHERE ct."createdAt" >= NOW() - INTERVAL '6 months'
        GROUP BY DATE_TRUNC('month', ct."createdAt")
        ORDER BY DATE_TRUNC('month', ct."createdAt") ASC
      `,
    ]);

    return NextResponse.json({
      summary: {
        revenue30d: Number(agg30d._sum.commissionAmount ?? 0),
        count30d: agg30d._count.id,
        totalRevenue: Number(totalAgg._sum.commissionAmount ?? 0),
      },
      byMonth,
    });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
