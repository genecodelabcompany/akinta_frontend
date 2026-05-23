import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";

export async function GET(_: NextRequest, { params }: { params: { slug: string } }) {
  try {
    const store = await prisma.store.findUnique({
      where: { slug: params.slug },
      include: {
        sellerProfile: {
          select: { rating: true, totalOrders: true, verificationStatus: true },
        },
        _count: { select: { products: true } },
      },
    });

    if (!store || !store.isActive) return NextResponse.json({ error: "Store not found" }, { status: 404 });

    return NextResponse.json({ store });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
