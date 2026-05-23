import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { initializePayment } from "@/lib/paystack/client";
import { generateReference } from "@/lib/utils/helpers";

const schema = z.object({ orderId: z.string() });

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth("CUSTOMER");
  if (error) return error;

  try {
    const { orderId } = schema.parse(await req.json());

    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: session!.user.id, status: "PENDING" },
      include: { customer: true },
    });

    if (!order) return NextResponse.json({ error: "Order not found or already paid" }, { status: 404 });

    const reference = generateReference("PAY");

    const paystackData = await initializePayment({
      email: order.customer.email,
      amount: Number(order.total),
      reference,
      callbackUrl: `${process.env.NEXTAUTH_URL}/api/payments/callback?reference=${reference}`,
      metadata: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerId: session!.user.id,
      },
    });

    // Create payment record
    await prisma.payment.create({
      data: {
        orderId: order.id,
        customerId: session!.user.id,
        paystackReference: reference,
        amount: order.total,
        status: "PENDING",
        metadata: paystackData.data,
      },
    });

    return NextResponse.json({ authorizationUrl: paystackData.data.authorization_url, reference });
  } catch (err: any) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    console.error("[PAYMENT INIT ERROR]", err);
    return NextResponse.json({ error: "Failed to initialize payment" }, { status: 500 });
  }
}
