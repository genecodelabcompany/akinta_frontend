import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;
  const { id, ...data } = await req.json();
  const rule = await prisma.commissionRule.update({ where: { id: params.id }, data });
  return NextResponse.json({ rule });
}
