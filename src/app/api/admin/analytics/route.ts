import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(req: NextRequest) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  const url = new URL(req.url);
  const days = parseInt(url.searchParams.get("days") ?? "30");
  const since = new Date(); since.setDate(since.getDate() - days);

  try {
    const [gmvAgg, revenueAgg, orderCount, newUsers, escrowHeld, openDisputes, pendingSellers, pendingWithdrawals, usersByRole, ordersByStatus, revenueByDay] = await Promise.all([
      prisma.order.aggregate({ where: { createdAt: { gte: since }, status: { not: "CANCELLED" } }, _sum: { total: true } }),
      prisma.commissionTransaction.aggregate({ where: { createdAt: { gte: since } }, _sum: { commissionAmount: true } }),
      prisma.order.count({ where: { createdAt: { gte: since } } }),
      prisma.user.count({ where: { createdAt: { gte: since } } }),
      prisma.escrowTransaction.aggregate({ where: { status: "HELD" }, _sum: { amount: true } }),
      prisma.dispute.count({ where: { status: { in: ["OPEN", "UNDER_REVIEW"] } } }),
      prisma.sellerProfile.count({ where: { verificationStatus: "PENDING" } }),
      prisma.withdrawal.count({ where: { status: "PENDING" } }),
      prisma.user.groupBy({ by: ["role"], _count: { id: true } }),
      prisma.order.groupBy({ by: ["status"], where: { createdAt: { gte: since } }, _count: { id: true } }),
      prisma.$queryRaw<{ day: string; gmv: number; revenue: number }[]>`
        SELECT
          DATE(o."createdAt") as day,
          COALESCE(SUM(o.total), 0)::float as gmv,
          COALESCE(SUM(ct."commissionAmount"), 0)::float as revenue
        FROM "Order" o
        LEFT JOIN "CommissionTransaction" ct ON ct."orderId" = o.id
        WHERE o."createdAt" >= ${since} AND o.status != 'CANCELLED'
        GROUP BY DATE(o."createdAt")
        ORDER BY day ASC
      `,
    ]);

    const totalOrders = await prisma.order.count({ where: { createdAt: { gte: since }, status: { not: "CANCELLED" } } });
    const gmv = Number(gmvAgg._sum.total ?? 0);

    return NextResponse.json({
      summary: {
        gmv,
        platformRevenue: Number(revenueAgg._sum.commissionAmount ?? 0),
        orders: orderCount,
        newUsers,
        escrowHeld: Number(escrowHeld._sum.amount ?? 0),
        openDisputes,
        pendingSellers,
        pendingWithdrawals,
        avgOrderValue: totalOrders > 0 ? gmv / totalOrders : 0,
      },
      usersByRole: Object.fromEntries(usersByRole.map((r) => [r.role, r._count.id])),
      ordersByStatus: Object.fromEntries(ordersByStatus.map((r) => [r.status, r._count.id])),
      revenueByDay,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
