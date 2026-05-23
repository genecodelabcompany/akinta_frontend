import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const seller = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!seller) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const stores = await prisma.store.findMany({ where: { sellerId: seller.id }, select: { id: true } });
    const storeIds = stores.map((s) => s.id);

    const now = new Date();
    const thirtyDaysAgo = new Date(now); thirtyDaysAgo.setDate(now.getDate() - 30);
    const sixtyDaysAgo = new Date(now); sixtyDaysAgo.setDate(now.getDate() - 60);

    const [ordersThisMonth, ordersPrevMonth, allOrders, topProducts, revenueByDay] = await Promise.all([
      prisma.order.aggregate({
        where: { items: { some: { product: { storeId: { in: storeIds } } } }, createdAt: { gte: thirtyDaysAgo }, status: { not: "CANCELLED" } },
        _sum: { total: true }, _count: { id: true },
      }),
      prisma.order.aggregate({
        where: { items: { some: { product: { storeId: { in: storeIds } } } }, createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo }, status: { not: "CANCELLED" } },
        _sum: { total: true }, _count: { id: true },
      }),
      prisma.order.findMany({
        where: { items: { some: { product: { storeId: { in: storeIds } } } }, createdAt: { gte: thirtyDaysAgo } },
        select: { createdAt: true, total: true, status: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.orderItem.groupBy({
        by: ["productId"],
        where: { product: { storeId: { in: storeIds } }, order: { createdAt: { gte: thirtyDaysAgo }, status: { not: "CANCELLED" } } },
        _sum: { quantity: true, total: true },
        orderBy: { _sum: { total: "desc" } },
        take: 5,
      }),
      prisma.$queryRaw<{ day: string; revenue: number; orders: number }[]>`
        SELECT
          DATE(o."createdAt") as day,
          SUM(o.total)::float as revenue,
          COUNT(o.id)::int as orders
        FROM "Order" o
        WHERE o."createdAt" >= ${thirtyDaysAgo}
          AND o.status != 'CANCELLED'
          AND EXISTS (
            SELECT 1 FROM "OrderItem" oi
            JOIN "Product" p ON oi."productId" = p.id
            WHERE oi."orderId" = o.id AND p."storeId" = ANY(${storeIds})
          )
        GROUP BY DATE(o."createdAt")
        ORDER BY day ASC
      `,
    ]);

    const topProductIds = topProducts.map((p) => p.productId);
    const productDetails = await prisma.product.findMany({
      where: { id: { in: topProductIds } },
      select: { id: true, name: true, images: true, price: true },
    });

    const topProductsWithDetails = topProducts.map((tp) => ({
      ...tp,
      product: productDetails.find((p) => p.id === tp.productId),
    }));

    const statusCounts = allOrders.reduce((acc: Record<string, number>, o) => {
      acc[o.status] = (acc[o.status] ?? 0) + 1;
      return acc;
    }, {});

    return NextResponse.json({
      summary: {
        revenueThisMonth: Number(ordersThisMonth._sum.total ?? 0),
        revenuePrevMonth: Number(ordersPrevMonth._sum.total ?? 0),
        ordersThisMonth: ordersThisMonth._count.id,
        ordersPrevMonth: ordersPrevMonth._count.id,
      },
      revenueByDay,
      topProducts: topProductsWithDetails,
      ordersByStatus: statusCounts,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
