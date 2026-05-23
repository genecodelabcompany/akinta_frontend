import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth();
  if (error) return error;

  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        customer: { select: { firstName: true, lastName: true, email: true, phone: true } },
        items: {
          include: { product: { select: { name: true, images: true, storeId: true } } },
        },
        payment: { select: { status: true, paystackReference: true, channel: true } },
        shipment: { include: { deliveryJob: { include: { partner: { select: { companyName: true } } } } } },
        escrow: true,
        dispute: true,
      },
    });

    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const role = session!.user.role;
    const userId = session!.user.id;

    if (role === "CUSTOMER" && order.customerId !== userId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (role === "SELLER") {
      const seller = await prisma.sellerProfile.findUnique({ where: { userId } });
      const stores = await prisma.store.findMany({ where: { sellerId: seller?.id }, select: { id: true } });
      const storeIds = new Set(stores.map((s) => s.id));
      if (!order.items.some((i) => storeIds.has(i.product.storeId))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ order });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
