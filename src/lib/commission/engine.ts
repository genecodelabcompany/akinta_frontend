import prisma from "@/lib/db/client";
import { nanoid } from "nanoid";

export interface CommissionCalculation {
  orderAmount: number;
  commissionRate: number;
  fixedFee: number;
  commissionAmount: number;
  sellerPayout: number;
  ruleId?: string;
  ruleName?: string;
}

export async function calculateCommission(params: {
  orderAmount: number;
  categoryId?: string;
  sellerId?: string;
}): Promise<CommissionCalculation> {
  const { orderAmount, categoryId, sellerId } = params;
  const defaultRate = parseFloat(process.env.PLATFORM_COMMISSION_RATE ?? "0.03");

  // Find applicable commission rule (priority order)
  const rule = await prisma.commissionRule.findFirst({
    where: {
      isActive: true,
      OR: [
        { categoryId: categoryId ?? null },
        { categoryId: null },
      ],
      AND: [
        { OR: [{ minOrderAmount: null }, { minOrderAmount: { lte: orderAmount } }] },
        { OR: [{ maxOrderAmount: null }, { maxOrderAmount: { gte: orderAmount } }] },
        {
          OR: [
            { validFrom: null },
            { validFrom: { lte: new Date() } },
          ],
        },
        {
          OR: [
            { validUntil: null },
            { validUntil: { gte: new Date() } },
          ],
        },
      ],
    },
    orderBy: { priority: "desc" },
  });

  let commissionRate = defaultRate;
  let fixedFee = 0;
  let ruleId: string | undefined;
  let ruleName: string | undefined;

  if (rule) {
    ruleId = rule.id;
    ruleName = rule.name;
    if (rule.ruleType === "PERCENTAGE" && rule.percentage) {
      commissionRate = Number(rule.percentage);
    } else if (rule.ruleType === "FIXED" && rule.fixedAmount) {
      commissionRate = 0;
      fixedFee = Number(rule.fixedAmount);
    } else if (rule.ruleType === "HYBRID") {
      commissionRate = rule.percentage ? Number(rule.percentage) : defaultRate;
      fixedFee = rule.fixedAmount ? Number(rule.fixedAmount) : 0;
    }
  }

  const commissionAmount = orderAmount * commissionRate + fixedFee;
  const sellerPayout = orderAmount - commissionAmount;

  return {
    orderAmount,
    commissionRate,
    fixedFee,
    commissionAmount: Math.round(commissionAmount * 100) / 100,
    sellerPayout: Math.round(sellerPayout * 100) / 100,
    ruleId,
    ruleName,
  };
}

export async function recordCommission(params: {
  paymentId: string;
  orderId: string;
  sellerId: string;
  calculation: CommissionCalculation;
}) {
  const tx = await prisma.commissionTransaction.create({
    data: {
      paymentId: params.paymentId,
      ruleId: params.calculation.ruleId ?? null,
      orderId: params.orderId,
      sellerId: params.sellerId,
      orderAmount: params.calculation.orderAmount,
      rateApplied: params.calculation.commissionRate,
      fixedFee: params.calculation.fixedFee,
      commissionAmount: params.calculation.commissionAmount,
      sellerPayout: params.calculation.sellerPayout,
    },
  });

  return tx;
}

export function calculateEscrowFee(amount: number, isProtected: boolean): number {
  if (!isProtected) return 0;
  const percentage = amount * 0.01;
  return Math.max(percentage, 5);
}

export function calculateDeliveryMargin(logisticsCost: number): number {
  return Math.round(logisticsCost * 0.2 * 100) / 100;
}
