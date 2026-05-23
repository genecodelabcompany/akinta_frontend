import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const seller = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!seller) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const [subscription, plans, productCount, aiUsage] = await Promise.all([
      prisma.subscription.findUnique({ where: { sellerId: seller.id }, include: { plan: true } }),
      prisma.subscriptionPlan.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
      prisma.product.count({ where: { store: { sellerId: seller.id }, isActive: true } }),
      prisma.aIRequest.count({ where: { userId: session!.user.id, createdAt: { gte: new Date(new Date().setDate(1)) } } }),
    ]);

    return NextResponse.json({
      subscription,
      plans,
      usage: { products: productCount, aiRequests: aiUsage, whatsappMessages: 0 },
    });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const { planId } = await req.json();
    const seller = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!seller) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan || !plan.isActive) return NextResponse.json({ error: "Plan not found" }, { status: 404 });

    const now = new Date();
    const end = new Date(now); end.setMonth(end.getMonth() + 1);

    const subscription = await prisma.subscription.upsert({
      where: { sellerId: seller.id },
      update: { planId, status: "ACTIVE", currentPeriodStart: now, currentPeriodEnd: end },
      create: { sellerId: seller.id, planId, status: "ACTIVE", currentPeriodStart: now, currentPeriodEnd: end },
      include: { plan: true },
    });

    return NextResponse.json({ subscription });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
