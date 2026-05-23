import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/helpers";
import { chat, answerProductQuestion } from "@/lib/ai/client";
import prisma from "@/lib/db/client";

const schema = z.object({
  message: z.string().min(1).max(2000),
  context: z.object({
    productId: z.string().optional(),
    orderId: z.string().optional(),
    storeId: z.string().optional(),
    type: z.enum(["CUSTOMER", "SELLER", "ADMIN"]).default("CUSTOMER"),
  }).optional(),
});

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth();
  if (error) return error;

  try {
    const { message, context } = schema.parse(await req.json());

    let contextData: any = {};

    if (context?.productId) {
      contextData.product = await prisma.product.findUnique({
        where: { id: context.productId },
        select: { name: true, price: true, description: true, stockQuantity: true, category: { select: { name: true } } },
      });
    }

    if (context?.orderId) {
      contextData.order = await prisma.order.findFirst({
        where: { id: context.orderId, customerId: session!.user.id },
        select: { orderNumber: true, status: true, total: true, createdAt: true },
      });
    }

    const aiResponse = await answerProductQuestion(message, contextData);

    // Log AI request
    await prisma.aIRequest.create({
      data: {
        userId: session!.user.id,
        type: context?.type ?? "CUSTOMER",
        prompt: message,
        response: aiResponse,
        isSuccess: true,
      },
    });

    return NextResponse.json({ response: aiResponse });
  } catch (err: any) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    console.error("[AI CHAT ERROR]", err);
    return NextResponse.json({ error: "AI assistant is temporarily unavailable" }, { status: 500 });
  }
}
