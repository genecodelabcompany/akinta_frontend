import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { generateOrderNumber } from "@/lib/utils/helpers";

const createOrderSchema = z.object({
  storeId: z.string(),
  items: z.array(z.object({
    productId: z.string(),
    variantId: z.string().optional(),
    quantity: z.number().int().positive(),
  })),
  addressId: z.string().optional(),
  notes: z.string().optional(),
  isProtected: z.boolean().default(false),
  promoCode: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const { error, session } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 20;
  const skip = (page - 1) * limit;
  const status = searchParams.get("status");

  try {
    const role = session!.user.role;
    const where: any = {};

    if (role === "CUSTOMER") {
      where.customerId = session!.user.id;
    } else if (role === "SELLER") {
      const sellerProfile = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id }, include: { store: true } });
      where.storeId = sellerProfile?.store?.id;
    } else if (role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (status) where.status = status;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: { include: { product: { select: { name: true, images: true } } } },
          customer: { select: { firstName: true, lastName: true, email: true, phone: true } },
          store: { select: { name: true, slug: true } },
          payment: { select: { status: true, amount: true } },
          shipment: { select: { status: true, trackingNumber: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);

    return NextResponse.json({ orders, total, page, pages: Math.ceil(total / limit) });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth("CUSTOMER");
  if (error) return error;

  try {
    const body = await req.json();
    const data = createOrderSchema.parse(body);

    // Fetch products and validate stock
    const productIds = data.items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    });

    if (products.length !== productIds.length) {
      return NextResponse.json({ error: "One or more products not found or unavailable" }, { status: 400 });
    }

    // Calculate totals
    let subtotal = 0;
    const orderItems = data.items.map((item) => {
      const product = products.find((p) => p.id === item.productId)!;
      const unitPrice = Number(product.price);
      const total = unitPrice * item.quantity;
      subtotal += total;
      return {
        productId: item.productId,
        variantId: item.variantId,
        productName: product.name,
        productImage: product.images[0],
        quantity: item.quantity,
        unitPrice,
        total,
      };
    });

    const deliveryFee = 10; // TODO: calculate from logistics
    const escrowFee = data.isProtected ? Math.max(subtotal * 0.01, 5) : 0;
    const total = subtotal + deliveryFee + escrowFee;

    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        customerId: session!.user.id,
        storeId: data.storeId,
        addressId: data.addressId,
        subtotal,
        deliveryFee,
        escrowFee,
        total,
        notes: data.notes,
        isProtected: data.isProtected,
        items: { create: orderItems },
      },
      include: { items: true },
    });

    // Notify seller
    const store = await prisma.store.findUnique({ where: { id: data.storeId }, include: { sellerProfile: true } });
    if (store) {
      await prisma.notification.create({
        data: {
          userId: store.sellerProfile.userId,
          type: "NEW_ORDER",
          title: "New Order Received!",
          body: `Order #${order.orderNumber} for GHS ${total.toFixed(2)} is awaiting payment.`,
          metadata: { orderId: order.id },
        },
      });
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (err: any) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
