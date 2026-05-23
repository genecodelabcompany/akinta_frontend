import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    const { isActive, role } = await req.json();

    const user = await prisma.user.update({
      where: { id: params.id },
      data: {
        ...(isActive !== undefined ? { isActive } : {}),
        ...(role ? { role } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session!.user.id,
        action: isActive !== undefined ? (isActive ? "USER_REACTIVATED" : "USER_SUSPENDED") : "USER_ROLE_CHANGED",
        resource: "User",
        resourceId: params.id,
        newData: { isActive, role },
      },
    });

    return NextResponse.json({ user });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
