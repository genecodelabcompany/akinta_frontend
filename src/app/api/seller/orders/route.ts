import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(req: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q");

  try {
    const seller = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!seller) return NextResponse.json({ error: "Seller not found" }, { status: 404 });

    const stores = await prisma.store.findMany({ where: { sellerId: seller.id }, select: { id: true } });
    const storeIds = stores.map((s) => s.id);

    const orders = await prisma.order.findMany({
      where: {
        items: { some: { product: { storeId: { in: storeIds } } } },
        ...(status && status !== "ALL" ? { status: status as any } : {}),
        ...(q ? { orderNumber: { contains: q, mode: "insensitive" } } : {}),
      },
      include: {
        customer: { select: { firstName: true, lastName: true, email: true, phone: true } },
        items: {
          include: { product: { select: { name: true, images: true, storeId: true } } },
        },
        shipment: true,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({ orders });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}
