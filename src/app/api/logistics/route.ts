import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest) {
  const { error, session } = await requireAuth("LOGISTICS");
  if (error) return error;

  try {
    const partner = await prisma.logisticsProfile.findUnique({ where: { userId: session!.user.id } });
    if (!partner) return NextResponse.json({ error: "Partner not found" }, { status: 404 });

    const jobs = await prisma.deliveryJob.findMany({
      where: { partnerId: partner.id },
      include: {
        shipment: {
          include: {
            order: {
              select: { orderNumber: true, total: true, customer: { select: { firstName: true, lastName: true, phone: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    const [completedCount, totalEarnings] = await Promise.all([
      prisma.deliveryJob.count({ where: { partnerId: partner.id, status: "DELIVERED" } }),
      prisma.deliveryJob.aggregate({ where: { partnerId: partner.id, status: "DELIVERED" }, _sum: { partnerEarnings: true } }),
    ]);

    const stats = {
      pending: jobs.filter((j) => ["PENDING", "ACCEPTED"].includes(j.status)).length,
      completed: completedCount,
      earnings: Number(totalEarnings._sum.partnerEarnings ?? 0),
      rating: Number(partner.rating ?? 0),
    };

    return NextResponse.json({ jobs, stats });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch logistics data" }, { status: 500 });
  }
}
