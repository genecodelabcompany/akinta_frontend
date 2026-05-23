import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(req: NextRequest) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  const url = new URL(req.url);
  const status = url.searchParams.get("status");

  try {
    const disputes = await prisma.dispute.findMany({
      where: status && status !== "ALL" ? { status: status as any } : {},
      include: {
        order: { select: { orderNumber: true, total: true, customerId: true, store: { select: { sellerProfile: { select: { userId: true } } } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const userIds = Array.from(new Set(disputes.map((d) => d.raisedBy).filter(Boolean)));
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, firstName: true, lastName: true, email: true },
    });
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    const enriched = disputes.map((d) => ({
      ...d,
      initiator: userMap[d.raisedBy] ?? null,
      respondent: null,
    }));

    return NextResponse.json({ disputes: enriched });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
