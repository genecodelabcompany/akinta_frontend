import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/helpers";
import { generateProductDescription } from "@/lib/ai/client";
import prisma from "@/lib/db/client";

const schema = z.object({
  name: z.string().min(1),
  category: z.string().optional(),
  price: z.number().optional(),
  attributes: z.record(z.string()).optional(),
});

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const data = schema.parse(await req.json());
    const description = await generateProductDescription(data);

    await prisma.aIRequest.create({
      data: { userId: session!.user.id, type: "PRODUCT_DESCRIPTION", prompt: JSON.stringify(data), response: description, isSuccess: true },
    });

    return NextResponse.json({ description });
  } catch (err: any) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    return NextResponse.json({ error: "Failed to generate description" }, { status: 500 });
  }
}
