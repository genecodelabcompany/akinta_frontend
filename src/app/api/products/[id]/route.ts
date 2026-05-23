import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: {
        category: true,
        store: { include: { sellerProfile: { include: { user: { select: { firstName: true, lastName: true } } } } } },
        variants: true,
        reviews: { include: { user: { select: { firstName: true, lastName: true, avatarUrl: true } } }, orderBy: { createdAt: "desc" }, take: 10 },
        _count: { select: { reviews: true } },
      },
    });

    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    await prisma.product.update({ where: { id: params.id }, data: { viewCount: { increment: 1 } } });

    return NextResponse.json({ product });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const body = await req.json();
    const sellerProfile = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id }, include: { store: true } });
    const product = await prisma.product.findFirst({ where: { id: params.id, storeId: sellerProfile?.store?.id } });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const updated = await prisma.product.update({ where: { id: params.id }, data: body });

    if (body.stockQuantity !== undefined && body.stockQuantity !== product.stockQuantity) {
      await prisma.inventoryRecord.create({
        data: { productId: product.id, changeType: "ADJUSTMENT", quantity: body.stockQuantity - product.stockQuantity, previousQty: product.stockQuantity, newQty: body.stockQuantity, createdBy: session!.user.id },
      });
    }

    return NextResponse.json({ product: updated });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const sellerProfile = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id }, include: { store: true } });
    const product = await prisma.product.findFirst({ where: { id: params.id, storeId: sellerProfile?.store?.id } });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    await prisma.product.update({ where: { id: params.id }, data: { isActive: false } });
    return NextResponse.json({ success: true });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
