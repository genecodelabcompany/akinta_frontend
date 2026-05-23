import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { subDays, startOfMonth } from "date-fns";

export async function GET(req: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const sellerProfile = await prisma.sellerProfile.findUnique({
      where: { userId: session!.user.id },
      include: { store: true, subscription: { include: { plan: true } } },
    });

    if (!sellerProfile?.store) return NextResponse.json({ error: "Store not found" }, { status: 404 });

    const storeId = sellerProfile.store.id;
    const now = new Date();
    const last30 = subDays(now, 30);
    const last7 = subDays(now, 7);
    const monthStart = startOfMonth(now);

    const [
      totalOrders, recentOrders, totalRevenue, pendingOrders,
      totalProducts, activeProducts, wallet, escrowHeld,
      notifications, revenueByDay, topProducts,
    ] = await Promise.all([
      prisma.order.count({ where: { storeId } }),
      prisma.order.findMany({
        where: { storeId, createdAt: { gte: last7 } },
        include: { items: { include: { product: { select: { name: true, images: true } } } }, customer: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.order.aggregate({ where: { storeId, status: { in: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] } }, _sum: { total: true } }),
      prisma.order.count({ where: { storeId, status: "PENDING" } }),
      prisma.product.count({ where: { storeId } }),
      prisma.product.count({ where: { storeId, isActive: true } }),
      prisma.wallet.findUnique({ where: { userId: session!.user.id } }),
      prisma.escrowTransaction.aggregate({ where: { sellerId: session!.user.id, status: "HELD" }, _sum: { sellerAmount: true } }),
      prisma.notification.findMany({ where: { userId: session!.user.id, isRead: false }, orderBy: { createdAt: "desc" }, take: 5 }),
      prisma.order.groupBy({
        by: ["createdAt"],
        where: { storeId, createdAt: { gte: last30 }, status: { not: "CANCELLED" } },
        _sum: { total: true },
        _count: true,
      }),
      prisma.orderItem.groupBy({
        by: ["productId"],
        where: { order: { storeId, createdAt: { gte: last30 } } },
        _sum: { quantity: true, total: true },
        orderBy: { _sum: { total: "desc" } },
        take: 5,
      }),
    ]);

    return NextResponse.json({
      store: sellerProfile.store,
      subscription: sellerProfile.subscription,
      metrics: {
        totalOrders,
        pendingOrders,
        totalRevenue: Number(totalRevenue._sum.total ?? 0),
        walletBalance: Number(wallet?.balance ?? 0),
        escrowHeld: Number(escrowHeld._sum.sellerAmount ?? 0),
        totalProducts,
        activeProducts,
      },
      recentOrders,
      notifications,
      revenueByDay,
      topProducts,
    });
  } catch (error) {
    console.error("[SELLER DASHBOARD ERROR]", error);
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 });
  }
}
