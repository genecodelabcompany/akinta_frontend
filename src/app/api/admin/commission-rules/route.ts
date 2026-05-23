import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest) {
  const { error } = await requireAuth("ADMIN");
  if (error) return error;
  const rules = await prisma.commissionRule.findMany({ orderBy: [{ priority: "desc" }, { createdAt: "asc" }] });
  return NextResponse.json({ rules });
}
