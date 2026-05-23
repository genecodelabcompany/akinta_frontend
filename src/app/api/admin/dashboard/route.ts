import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { subDays, startOfMonth } from "date-fns";

export async function GET(_: NextRequest) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    const now = new Date();
    const last30 = subDays(now, 30);
    const last7 = subDays(now, 7);

    const [
      totalUsers, newUsers7d, totalSellers, pendingSellers,
      totalOrders, ordersLast30d, totalRevenue, escrowHeld,
      openDisputes, totalProducts, activeProducts,
      recentOrders, pendingWithdrawals, recentAuditLogs,
      commissionRevenue, usersByRole, ordersByStatus,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: last7 } } }),
      prisma.sellerProfile.count(),
      prisma.sellerProfile.count({ where: { verificationStatus: "PENDING" } }),
      prisma.order.count(),
      prisma.order.count({ where: { createdAt: { gte: last30 } } }),
      prisma.payment.aggregate({ where: { status: "SUCCESS" }, _sum: { amount: true } }),
      prisma.escrowTransaction.aggregate({ where: { status: "HELD" }, _sum: { amount: true } }),
      prisma.dispute.count({ where: { status: "OPEN" } }),
      prisma.product.count(),
      prisma.product.count({ where: { isActive: true } }),
      prisma.order.findMany({
        include: { customer: { select: { firstName: true, lastName: true, email: true } }, store: { select: { name: true } }, payment: { select: { status: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.withdrawal.count({ where: { status: "PENDING" } }),
      prisma.auditLog.findMany({ include: { user: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" }, take: 20 }),
      prisma.commissionTransaction.aggregate({ _sum: { commissionAmount: true } }),
      prisma.user.groupBy({ by: ["role"], _count: { id: true } }),
      prisma.order.groupBy({ by: ["status"], _count: { id: true } }),
    ]);

    const platformRevenue = Number(commissionRevenue._sum.commissionAmount ?? 0);
    const gmv = Number(totalRevenue._sum.amount ?? 0);

    return NextResponse.json({
      metrics: {
        totalUsers,
        newUsers7d,
        totalSellers,
        pendingSellers,
        totalOrders,
        ordersLast30d,
        gmv,
        platformRevenue,
        escrowHeld: Number(escrowHeld._sum.amount ?? 0),
        openDisputes,
        totalProducts,
        activeProducts,
        pendingWithdrawals,
      },
      recentOrders,
      recentAuditLogs,
      usersByRole,
      ordersByStatus,
    });
  } catch (error) {
    console.error("[ADMIN DASHBOARD ERROR]", error);
    return NextResponse.json({ error: "Failed to fetch admin data" }, { status: 500 });
  }
}
