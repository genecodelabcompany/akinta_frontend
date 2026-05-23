import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    const body = await req.json();
    const { id, _count, ...data } = body;
    const plan = await prisma.subscriptionPlan.update({ where: { id: params.id }, data });
    return NextResponse.json({ plan });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    await prisma.subscriptionPlan.update({ where: { id: params.id }, data: { isActive: false } });
    return NextResponse.json({ success: true });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
