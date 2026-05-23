import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/helpers";
import { releaseEscrow, freezeEscrow, refundEscrow } from "@/lib/escrow/engine";

const schema = z.object({
  action: z.enum(["RELEASE", "FREEZE", "REFUND"]),
  reason: z.string().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireAuth("ADMIN");
  if (error) return error;

  try {
    const { action, reason } = schema.parse(await req.json());

    if (action === "RELEASE") {
      await releaseEscrow({ orderId: params.id, releasedBy: session!.user.id, reason });
    } else if (action === "FREEZE") {
      await freezeEscrow(params.id, session!.user.id, reason ?? "Admin freeze");
    } else if (action === "REFUND") {
      await refundEscrow({ orderId: params.id, adminId: session!.user.id, reason: reason ?? "Admin refund" });
    }

    return NextResponse.json({ success: true, action });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Escrow action failed" }, { status: 500 });
  }
}
