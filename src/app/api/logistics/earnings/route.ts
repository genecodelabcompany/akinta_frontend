import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest) {
  const { error, session } = await requireAuth("LOGISTICS");
  if (error) return error;

  try {
    const partner = await prisma.logisticsProfile.findUnique({ where: { userId: session!.user.id } });
    if (!partner) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thirtyDaysAgo = new Date(now); thirtyDaysAgo.setDate(now.getDate() - 30);

    const [totalAgg, monthAgg, recentJobs, earningsByDay] = await Promise.all([
      prisma.deliveryJob.aggregate({
        where: { partnerId: partner.id, status: "DELIVERED" },
        _sum: { partnerEarnings: true },
      }),
      prisma.deliveryJob.aggregate({
        where: { partnerId: partner.id, status: "DELIVERED", deliveredAt: { gte: monthStart } },
        _sum: { partnerEarnings: true },
      }),
      prisma.deliveryJob.findMany({
        where: { partnerId: partner.id, status: "DELIVERED" },
        include: { shipment: { include: { order: { select: { orderNumber: true } } } } },
        orderBy: { deliveredAt: "desc" },
        take: 20,
      }),
      prisma.$queryRaw<{ day: string; earnings: number }[]>`
        SELECT DATE(dj."deliveredAt") as day, SUM(dj."partnerEarnings")::float as earnings
        FROM "DeliveryJob" dj
        WHERE dj."partnerId" = ${partner.id} AND dj.status = 'DELIVERED' AND dj."deliveredAt" >= ${thirtyDaysAgo}
        GROUP BY DATE(dj."deliveredAt")
        ORDER BY day ASC
      `,
    ]);

    const wallet = await prisma.wallet.findUnique({ where: { userId: session!.user.id } });

    return NextResponse.json({
      stats: {
        totalEarnings: Number(totalAgg._sum.partnerEarnings ?? 0),
        monthEarnings: Number(monthAgg._sum.partnerEarnings ?? 0),
        completedJobs: partner.completedJobs,
        pendingPayout: Number(wallet?.balance ?? 0),
      },
      recentJobs,
      earningsByDay,
    });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
