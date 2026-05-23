import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import bcrypt from "bcryptjs";
import { requireAuth } from "@/lib/auth/helpers";

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth();
  if (error) return error;

  try {
    const { oldPassword, newPassword } = await req.json();
    if (!oldPassword || !newPassword || newPassword.length < 8) {
      return NextResponse.json({ error: "New password must be at least 8 characters" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: session!.user.id } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const valid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!valid) return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });

    const hash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: session!.user.id }, data: { passwordHash: hash } });

    return NextResponse.json({ success: true });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
