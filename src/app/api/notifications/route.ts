import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(req: NextRequest) {
  const { error, session } = await requireAuth();
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const unread = searchParams.get("unread") === "true";
    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = 20;

    const where: any = { userId: session!.user.id };
    if (unread) where.isRead = false;

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
      prisma.notification.count({ where: { userId: session!.user.id, isRead: false } }),
    ]);

    return NextResponse.json({ notifications, unreadCount });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const { error, session } = await requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    if (body.markAllRead) {
      await prisma.notification.updateMany({ where: { userId: session!.user.id, isRead: false }, data: { isRead: true } });
    } else if (body.id) {
      await prisma.notification.update({ where: { id: body.id }, data: { isRead: true } });
    }
    return NextResponse.json({ success: true });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to update notification" }, { status: 500 });
  }
}
