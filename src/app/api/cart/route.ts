import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(req: NextRequest) {
  const { error, session } = await requireAuth("CUSTOMER");
  if (error) return error;

  try {
    let cart = await prisma.cart.findUnique({
      where: { userId: session!.user.id },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, price: true, images: true, stockQuantity: true, isActive: true, store: { select: { id: true, name: true, slug: true } } } },
            variant: true,
          },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        where: { userId: session!.user.id },
        data: { userId: session!.user.id },
        include: { items: { include: { product: true, variant: true } } },
      } as any) as any;
    }

    const subtotal = (cart?.items ?? []).reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);

    return NextResponse.json({ cart, subtotal });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch cart" }, { status: 500 });
  }
}

const addSchema = z.object({
  productId: z.string(),
  variantId: z.string().optional(),
  quantity: z.number().int().positive().default(1),
});

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth("CUSTOMER");
  if (error) return error;

  try {
    const { productId, variantId, quantity } = addSchema.parse(await req.json());

    const product = await prisma.product.findUnique({ where: { id: productId, isActive: true } });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    if (product.trackInventory && product.stockQuantity < quantity) {
      return NextResponse.json({ error: "Insufficient stock" }, { status: 400 });
    }

    let cart = await prisma.cart.findUnique({ where: { userId: session!.user.id } });
    if (!cart) cart = await prisma.cart.create({ data: { userId: session!.user.id } });

    const existing = await prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId, variantId: variantId ?? null },
    });

    let item;
    if (existing) {
      item = await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: existing.quantity + quantity } });
    } else {
      item = await prisma.cartItem.create({ data: { cartId: cart.id, productId, variantId, quantity } });
    }

    return NextResponse.json({ item }, { status: 201 });
  } catch (err: any) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    return NextResponse.json({ error: "Failed to add to cart" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { error, session } = await requireAuth("CUSTOMER");
  if (error) return error;

  try {
    const cart = await prisma.cart.findUnique({ where: { userId: session!.user.id } });
    if (!cart) return NextResponse.json({ error: "Cart not found" }, { status: 404 });

    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return NextResponse.json({ success: true });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to clear cart" }, { status: 500 });
  }
}
