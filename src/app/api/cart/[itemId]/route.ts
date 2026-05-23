import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function PATCH(req: NextRequest, { params }: { params: { itemId: string } }) {
  const { error, session } = await requireAuth("CUSTOMER");
  if (error) return error;

  try {
    const { quantity } = await req.json();
    if (!quantity || quantity < 1) return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });

    const item = await prisma.cartItem.findUnique({
      where: { id: params.itemId },
      include: { cart: true, product: true },
    });
    if (!item || item.cart.userId !== session!.user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (item.product.trackInventory && item.product.stockQuantity < quantity) {
      return NextResponse.json({ error: "Insufficient stock" }, { status: 400 });
    }

    const updated = await prisma.cartItem.update({ where: { id: params.itemId }, data: { quantity } });
    return NextResponse.json({ item: updated });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { itemId: string } }) {
  const { error, session } = await requireAuth("CUSTOMER");
  if (error) return error;

  try {
    const item = await prisma.cartItem.findUnique({
      where: { id: params.itemId },
      include: { cart: true },
    });
    if (!item || item.cart.userId !== session!.user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.cartItem.delete({ where: { id: params.itemId } });
    return NextResponse.json({ success: true });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to remove item" }, { status: 500 });
  }
}
