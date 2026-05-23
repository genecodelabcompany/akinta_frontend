import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/helpers";
import { analyzeImageForSourcing, generateSearchKeywordsFromImage } from "@/lib/ai/client";
import prisma from "@/lib/db/client";

const schema = z.object({
  imageUrl: z.string().url().optional(),
  description: z.string().optional(),
  budget: z.number().optional(),
  quantity: z.number().optional(),
});

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth(["SELLER", "ADMIN"]);
  if (error) return error;

  try {
    const data = schema.parse(await req.json());

    if (!data.imageUrl && !data.description) {
      return NextResponse.json({ error: "Provide an image URL or description" }, { status: 400 });
    }

    const analysisInput = data.description ?? `Product image at ${data.imageUrl}`;
    const [analysis, keywords] = await Promise.all([
      analyzeImageForSourcing(analysisInput),
      generateSearchKeywordsFromImage(analysisInput),
    ]);

    // Mock supplier results — integrate real supplier APIs here
    const mockResults = [
      {
        supplierId: "SUP001",
        supplierName: "Guangzhou Trade Co.",
        platform: "Alibaba",
        productName: `${analysis.category} Similar Item`,
        price: data.budget ? data.budget * 0.6 : 25,
        moq: 10,
        shippingTime: "15-25 days",
        rating: 4.7,
        imageUrl: data.imageUrl ?? "https://via.placeholder.com/200",
        url: "#",
        confidence: 0.85,
      },
      {
        supplierId: "SUP002",
        supplierName: "Shenzhen Wholesale Ltd.",
        platform: "1688",
        productName: `${analysis.category} Item (Bulk)`,
        price: data.budget ? data.budget * 0.45 : 18,
        moq: 50,
        shippingTime: "20-30 days",
        rating: 4.5,
        imageUrl: data.imageUrl ?? "https://via.placeholder.com/200",
        url: "#",
        confidence: 0.78,
      },
    ];

    const sourcingRequest = await prisma.sourcingRequest.create({
      data: {
        sellerId: session!.user.id,
        imageUrl: data.imageUrl,
        description: data.description,
        searchKeywords: keywords,
        status: "COMPLETED",
        results: { analysis, suppliers: mockResults },
      },
    });

    return NextResponse.json({
      requestId: sourcingRequest.id,
      analysis,
      keywords,
      suppliers: mockResults,
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    console.error("[SOURCING ERROR]", err);
    return NextResponse.json({ error: "Sourcing analysis failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { error, session } = await requireAuth(["SELLER", "ADMIN"]);
  if (error) return error;

  try {
    const requests = await prisma.sourcingRequest.findMany({
      where: { sellerId: session!.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    return NextResponse.json({ requests });
  } catch (_e) {
    return NextResponse.json({ error: "Failed to fetch sourcing requests" }, { status: 500 });
  }
}
