import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/helpers";
import { sendSellerApproval } from "@/lib/email/client";

const schema = z.object({
  action: z.enum(["APPROVE", "REJECT", "SUSPEND"]),
  notes: z.string().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    const { action, notes } = schema.parse(await req.json());

    const statusMap: Record<string, string> = { APPROVE: "APPROVED", REJECT: "REJECTED", SUSPEND: "SUSPENDED" };

    const seller = await prisma.sellerProfile.update({
      where: { id: params.id },
      data: {
        verificationStatus: statusMap[action] as any,
        verifiedAt: action === "APPROVE" ? new Date() : undefined,
        verifiedBy: session!.user.id,
      },
      include: { user: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: session!.user.id,
        action: `SELLER_${action}`,
        resource: "SellerProfile",
        resourceId: params.id,
        newData: { status: statusMap[action], notes },
      },
    });

    await sendSellerApproval(seller.user.email, seller.businessName, action === "APPROVE");

    await prisma.notification.create({
      data: {
        userId: seller.userId,
        type: `SELLER_${action}`,
        title: action === "APPROVE" ? "Store Approved!" : `Application ${action.toLowerCase()}d`,
        body: action === "APPROVE"
          ? "Congratulations! Your seller account has been approved. You can start listing products."
          : `Your seller application has been ${action.toLowerCase()}ed. ${notes ?? ""}`,
      },
    });

    return NextResponse.json({ seller });
  } catch (err: any) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: err.errors[0].message }, { status: 400 });
    return NextResponse.json({ error: "Failed to update seller" }, { status: 500 });
  }
}
