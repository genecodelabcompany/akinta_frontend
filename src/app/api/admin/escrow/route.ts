import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(req: NextRequest) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q");

  try {
    const transactions = await prisma.escrowTransaction.findMany({
      where: {
        ...(status && status !== "ALL" ? { status: status as any } : {}),
        ...(q ? { order: { orderNumber: { contains: q, mode: "insensitive" } } } : {}),
      },
      include: {
        order: { select: { orderNumber: true, total: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const sellerIds = Array.from(new Set(transactions.map((t) => t.sellerId).filter(Boolean)));
    const sellers = sellerIds.length > 0
      ? await prisma.sellerProfile.findMany({
          where: { id: { in: sellerIds } },
          select: { id: true, businessName: true, user: { select: { email: true, firstName: true, lastName: true } } },
        })
      : [];
    const sellerMap = Object.fromEntries(sellers.map((s) => [s.id, s]));

    const enriched = transactions.map((t) => ({ ...t, seller: sellerMap[t.sellerId] ?? null }));

    const summary = await prisma.escrowTransaction.groupBy({
      by: ["status"],
      _sum: { amount: true },
      _count: { id: true },
    });

    return NextResponse.json({ transactions: enriched, summary });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
