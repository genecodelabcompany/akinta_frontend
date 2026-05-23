import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { generateSlug } from "@/lib/utils/helpers";

const createSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  shortDescription: z.string().optional(),
  price: z.number().positive(),
  comparePrice: z.number().optional(),
  costPrice: z.number().optional(),
  sku: z.string().optional(),
  categoryId: z.string().optional(),
  images: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  stockQuantity: z.number().int().default(0),
  trackInventory: z.boolean().default(true),
  isActive: z.boolean().default(true),
  weight: z.number().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q");
    const categoryId = searchParams.get("categoryId");
    const storeId = searchParams.get("storeId");
    const storeSlug = searchParams.get("storeSlug");
    const featured = searchParams.get("featured") === "true";
    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "20"), 100);
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };
    if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }, { tags: { has: q.toLowerCase() } }];
    if (categoryId) where.categoryId = categoryId;
    if (featured) where.isFeatured = true;
    if (storeId) where.storeId = storeId;
    if (storeSlug) where.store = { slug: storeSlug };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: { select: { name: true, slug: true } }, store: { select: { name: true, slug: true } }, _count: { select: { reviews: true } } },
        orderBy: [{ isFeatured: "desc" }, { totalSold: "desc" }, { createdAt: "desc" }],
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({ products, total, page, limit, pages: Math.ceil(total / limit) });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const body = await req.json();
    const data = createSchema.parse(body);

    const sellerProfile = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id }, include: { store: true } });
    if (!sellerProfile?.store) return NextResponse.json({ error: "Store not found" }, { status: 404 });

    const baseSlug = generateSlug(data.name);
    let slug = baseSlug;
    let count = 0;
    while (await prisma.product.findFirst({ where: { storeId: sellerProfile.store.id, slug } })) {
      count++;
      slug = `${baseSlug}-${count}`;
    }

    const product = await prisma.product.create({
      data: { ...data, storeId: sellerProfile.store.id, slug },
    });

    if (data.trackInventory) {
      await prisma.inventoryRecord.create({
        data: { productId: product.id, changeType: "INITIAL", quantity: data.stockQuantity, previousQty: 0, newQty: data.stockQuantity, createdBy: session!.user.id },
      });
    }

    return NextResponse.json({ product }, { status: 201 });
  } catch (err: any) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
