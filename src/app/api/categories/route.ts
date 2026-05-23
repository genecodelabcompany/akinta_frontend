import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";

export async function GET(_: NextRequest) {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      include: { children: { where: { isActive: true } }, _count: { select: { products: true } } },
      orderBy: { sortOrder: "asc" },
    });
    return NextResponse.json({ categories });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
  }
}
