import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { initializePayment } from "@/lib/paystack/client";
import { calculateEscrowFee } from "@/lib/commission/engine";
import { nanoid } from "nanoid";

const schema = z.object({
  addressId: z.string().optional(),
  address: z.object({
    firstName: z.string(),
    lastName: z.string(),
    phone: z.string(),
    addressLine1: z.string(),
    city: z.string(),
    region: z.string(),
  }).optional(),
  isProtected: z.boolean().default(true),
  deliveryFee: z.number().default(0),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth("CUSTOMER");
  if (error) return error;

  try {
    const body = schema.parse(await req.json());

    const cart = await prisma.cart.findUnique({
      where: { userId: session!.user.id },
      include: {
        items: {
          include: {
            product: { include: { store: { select: { id: true, sellerId: true } } } },
            variant: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });

    const subtotal = cart.items.reduce((sum, item) => {
      const price = item.variant ? Number(item.variant.price) : Number(item.product.price);
      return sum + price * item.quantity;
    }, 0);

    const escrowFee = calculateEscrowFee(subtotal, body.isProtected);
    const total = subtotal + body.deliveryFee + escrowFee;

    const user = await prisma.user.findUnique({ where: { id: session!.user.id }, select: { email: true, firstName: true, lastName: true } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Get or create address
    let addressId = body.addressId;
    if (!addressId && body.address) {
      const newAddr = await prisma.address.create({
        data: { userId: session!.user.id, ...body.address, country: "GH" },
      });
      addressId = newAddr.id;
    }

    const storeId = cart.items[0].product.store.id;
    const orderNumber = `KINTA-${nanoid(8).toUpperCase()}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerId: session!.user.id,
        storeId,
        addressId,
        subtotal,
        deliveryFee: body.deliveryFee,
        escrowFee,
        total,
        isProtected: body.isProtected,
        notes: body.notes,
        status: "PENDING",
        items: {
          create: cart.items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            productName: item.product.name,
            productImage: item.product.images?.[0] ?? null,
            quantity: item.quantity,
            unitPrice: item.variant ? item.variant.price : item.product.price,
            total: (item.variant ? Number(item.variant.price) : Number(item.product.price)) * item.quantity,
          })),
        },
      },
    });

    const reference = `KINTA_${nanoid(16)}`;
    const paystackRes = await initializePayment({
      email: user.email,
      amount: Math.round(total * 100),
      reference,
      metadata: { orderId: order.id, customerId: session!.user.id },
    });

    await prisma.payment.create({
      data: {
        orderId: order.id,
        customerId: session!.user.id,
        paystackReference: reference,
        amount: total,
        status: "PENDING",
      },
    });

    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });

    return NextResponse.json({ authorizationUrl: paystackRes.data.authorization_url, orderId: order.id, reference });
  } catch (err: any) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    console.error(err);
    return NextResponse.json({ error: "Checkout failed" }, { status: 500 });
  }
}
