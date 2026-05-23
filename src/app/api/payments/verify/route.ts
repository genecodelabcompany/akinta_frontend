import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { verifyPayment } from "@/lib/paystack/client";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const reference = url.searchParams.get("reference");
  if (!reference) return NextResponse.json({ success: false, error: "Reference required" }, { status: 400 });

  try {
    const payment = await prisma.payment.findUnique({
      where: { paystackReference: reference },
      include: {
        order: {
          include: {
            items: { include: { product: { select: { name: true, images: true } } } },
          },
        },
      },
    });

    if (!payment) {
      const paystackData = await verifyPayment(reference);
      if (paystackData.data?.status === "success") {
        return NextResponse.json({ success: true, order: null });
      }
      return NextResponse.json({ success: false });
    }

    if (payment.status === "SUCCESS") {
      return NextResponse.json({ success: true, order: payment.order });
    }

    if (payment.status === "PENDING") {
      const paystackData = await verifyPayment(reference);
      if (paystackData.data?.status === "success") {
        return NextResponse.json({ success: true, order: payment.order });
      }
    }

    return NextResponse.json({ success: false });
  } catch (_e) {
    return NextResponse.json({ success: false, error: "Verification failed" }, { status: 500 });
  }
}
