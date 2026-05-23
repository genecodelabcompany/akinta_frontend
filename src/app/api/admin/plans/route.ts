import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    const plans = await prisma.subscriptionPlan.findMany({
      include: { _count: { select: { subscriptions: true } } },
      orderBy: { sortOrder: "asc" },
    });
    return NextResponse.json({ plans });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    const body = await req.json();
    const plan = await prisma.subscriptionPlan.create({ data: body });
    return NextResponse.json({ plan }, { status: 201 });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
