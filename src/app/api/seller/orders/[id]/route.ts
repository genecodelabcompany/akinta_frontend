import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
};

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const seller = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!seller) return NextResponse.json({ error: "Seller not found" }, { status: 404 });

    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        customer: { select: { firstName: true, lastName: true, email: true, phone: true } },
        items: { include: { product: { select: { name: true, images: true, price: true, storeId: true } } } },
        payment: true,
        shipment: { include: { deliveryJob: { include: { partner: true } } } },
        escrow: true,
        dispute: true,
      },
    });

    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const stores = await prisma.store.findMany({ where: { sellerId: seller.id }, select: { id: true } });
    const storeIds = new Set(stores.map((s) => s.id));
    const hasAccess = order.items.some((i) => storeIds.has(i.product.storeId));
    if (!hasAccess) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    return NextResponse.json({ order });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const { status, trackingNumber, notes } = await req.json();

    const seller = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!seller) return NextResponse.json({ error: "Seller not found" }, { status: 404 });

    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: { items: { include: { product: { select: { storeId: true } } } } },
    });
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const stores = await prisma.store.findMany({ where: { sellerId: seller.id }, select: { id: true } });
    const storeIds = new Set(stores.map((s) => s.id));
    if (!order.items.some((i) => storeIds.has(i.product.storeId))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const allowed = VALID_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(status)) {
      return NextResponse.json({ error: `Cannot transition from ${order.status} to ${status}` }, { status: 400 });
    }

    const updated = await prisma.order.update({
      where: { id: params.id },
      data: {
        status,
        ...(status === "SHIPPED" && trackingNumber ? {
          shipment: { update: { trackingNumber, status: "IN_TRANSIT" } },
        } : {}),
        ...(notes ? { notes } : {}),
      },
    });

    await prisma.notification.create({
      data: {
        userId: order.customerId,
        type: "ORDER_UPDATE",
        title: "Order Update",
        body: `Your order ${order.orderNumber} is now ${status.toLowerCase()}.`,
      },
    });

    return NextResponse.json({ order: updated });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
