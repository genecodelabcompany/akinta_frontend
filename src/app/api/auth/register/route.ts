import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import prisma from "@/lib/db/client";
import { generateSlug } from "@/lib/utils/helpers";
import { createReferralCode } from "@/lib/referral/engine";
import { getOrCreateWallet } from "@/lib/wallet/engine";
import { sendWelcomeEmail } from "@/lib/email/client";
import { processReferral, awardReferralReward } from "@/lib/referral/engine";

const schema = z.object({
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().optional(),
  role: z.enum(["CUSTOMER", "SELLER", "LOGISTICS"]).default("CUSTOMER"),
  businessName: z.string().optional(),
  referralCode: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = schema.parse(body);

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: data.email.toLowerCase() }, ...(data.phone ? [{ phone: data.phone }] : [])] },
    });
    if (existing) {
      return NextResponse.json({ error: "Account already exists with this email or phone" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email.toLowerCase(),
          phone: data.phone,
          passwordHash,
          role: data.role,
        },
      });

      if (data.role === "CUSTOMER") {
        await tx.customerProfile.create({ data: { userId: newUser.id } });
      } else if (data.role === "SELLER") {
        const sellerProfile = await tx.sellerProfile.create({
          data: {
            userId: newUser.id,
            businessName: data.businessName ?? `${data.firstName}'s Store`,
          },
        });
        const slug = generateSlug(`${data.businessName ?? data.firstName}-${data.lastName}`);
        await tx.store.create({
          data: {
            sellerId: sellerProfile.id,
            name: data.businessName ?? `${data.firstName}'s Store`,
            slug: `${slug}-${Date.now().toString(36)}`,
          },
        });
        // Assign free plan
        const freePlan = await tx.subscriptionPlan.findFirst({ where: { slug: "free" } });
        if (freePlan) {
          const now = new Date();
          const end = new Date(now);
          end.setFullYear(end.getFullYear() + 10);
          await tx.subscription.create({
            data: {
              sellerId: sellerProfile.id,
              planId: freePlan.id,
              status: "ACTIVE",
              currentPeriodStart: now,
              currentPeriodEnd: end,
            },
          });
        }
      } else if (data.role === "LOGISTICS") {
        await tx.logisticsProfile.create({ data: { userId: newUser.id, companyName: data.businessName } });
      }

      await tx.auditLog.create({
        data: { userId: newUser.id, action: "USER_REGISTERED", resource: "User", resourceId: newUser.id, newData: { role: data.role, email: data.email } },
      });

      return newUser;
    });

    // Post-transaction: create wallet, referral code, send email
    await Promise.allSettled([
      getOrCreateWallet(user.id, data.role === "SELLER" ? "SELLER" : "CUSTOMER"),
      createReferralCode(user.id),
      sendWelcomeEmail(user.email, `${user.firstName} ${user.lastName}`, data.role),
    ]);

    // Process referral if code provided
    if (data.referralCode) {
      const referralTx = await processReferral({ referralCode: data.referralCode, newUserId: user.id });
      if (referralTx) await awardReferralReward(referralTx.id);
    }

    return NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, role: user.role, firstName: user.firstName },
    }, { status: 201 });

  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("[REGISTER ERROR]", error);
    return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 });
  }
}
