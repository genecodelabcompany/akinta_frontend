import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";

export async function GET(_: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const seller = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!seller) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const store = await prisma.store.findFirst({
      where: { sellerId: seller.id },
      include: { _count: { select: { products: true } } },
    });

    return NextResponse.json({ store, seller });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const { error, session } = await requireAuth("SELLER");
  if (error) return error;

  try {
    const body = await req.json();
    const { name, description, logoUrl, bannerUrl, whatsappNumber, whatsappEnabled, ...sellerData } = body;

    const seller = await prisma.sellerProfile.findUnique({ where: { userId: session!.user.id } });
    if (!seller) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const [store] = await Promise.all([
      prisma.store.updateMany({
        where: { sellerId: seller.id },
        data: {
          ...(name ? { name } : {}),
          ...(description !== undefined ? { description } : {}),
          ...(logoUrl ? { logoUrl } : {}),
          ...(bannerUrl ? { bannerUrl } : {}),
          ...(whatsappNumber !== undefined ? { whatsappNumber } : {}),
          ...(whatsappEnabled !== undefined ? { whatsappEnabled } : {}),
        },
      }),
      Object.keys(sellerData).length > 0 ? prisma.sellerProfile.update({
        where: { id: seller.id },
        data: sellerData,
      }) : Promise.resolve(),
    ]);

    return NextResponse.json({ success: true });
  } catch (_e) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
