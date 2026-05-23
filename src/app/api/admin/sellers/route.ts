import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { sendSellerApproval } from "@/lib/email/client";

export async function GET(req: NextRequest) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? undefined;
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 20;
  const skip = (page - 1) * limit;

  try {
    const where: any = {};
    if (status) where.verificationStatus = status;

    const [sellers, total] = await Promise.all([
      prisma.sellerProfile.findMany({
        where,
        include: {
          user: { select: { firstName: true, lastName: true, email: true, phone: true, createdAt: true, isActive: true } },
          store: { select: { name: true, slug: true, isActive: true } },
          subscription: { include: { plan: { select: { name: true } } } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.sellerProfile.count({ where }),
    ]);

    return NextResponse.json({ sellers, total, page, pages: Math.ceil(total / limit) });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch sellers" }, { status: 500 });
  }
}
