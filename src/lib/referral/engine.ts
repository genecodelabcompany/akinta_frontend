import prisma from "@/lib/db/client";
import { nanoid } from "nanoid";

export async function createReferralCode(userId: string): Promise<string> {
  const code = `KINTA-${nanoid(6).toUpperCase()}`;
  await prisma.referralCode.create({ data: { userId, code } });
  return code;
}

export async function getUserReferralCode(userId: string) {
  let referralCode = await prisma.referralCode.findUnique({ where: { userId } });
  if (!referralCode) {
    const code = `KINTA-${nanoid(6).toUpperCase()}`;
    referralCode = await prisma.referralCode.create({ data: { userId, code } });
  }
  return referralCode;
}

export async function processReferral(params: {
  referralCode: string;
  newUserId: string;
  orderId?: string;
  orderAmount?: number;
}) {
  const code = await prisma.referralCode.findUnique({
    where: { code: params.referralCode, isActive: true },
  });
  if (!code) return null;

  // Prevent self-referral
  if (code.userId === params.newUserId) return null;

  // Get active campaign
  const campaign = await prisma.referralCampaign.findFirst({
    where: {
      isActive: true,
      OR: [{ startsAt: null }, { startsAt: { lte: new Date() } }],
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }] }],
    },
    orderBy: { createdAt: "desc" },
  });

  const rewardAmount = campaign?.referrerReward ? Number(campaign.referrerReward) : 5;

  const referralTx = await prisma.referralTransaction.create({
    data: {
      campaignId: campaign?.id,
      referrerId: code.userId,
      refereeId: params.newUserId,
      orderId: params.orderId,
      rewardAmount,
      status: "PENDING",
    },
  });

  await prisma.referralCode.update({
    where: { id: code.id },
    data: { useCount: { increment: 1 } },
  });

  return referralTx;
}

export async function awardReferralReward(referralTxId: string) {
  const tx = await prisma.referralTransaction.findUnique({ where: { id: referralTxId } });
  if (!tx || tx.status !== "PENDING") return null;

  // Credit reward wallet
  let rewardWallet = await prisma.rewardWallet.findUnique({ where: { userId: tx.referrerId } });
  if (!rewardWallet) {
    rewardWallet = await prisma.rewardWallet.create({
      data: { userId: tx.referrerId, balance: 0, lifetime: 0 },
    });
  }

  const newBalance = Number(rewardWallet.balance) + Number(tx.rewardAmount);
  const newLifetime = Number(rewardWallet.lifetime) + Number(tx.rewardAmount);

  await prisma.$transaction([
    prisma.rewardWallet.update({
      where: { id: rewardWallet.id },
      data: { balance: newBalance, lifetime: newLifetime },
    }),
    prisma.rewardLedger.create({
      data: {
        walletId: rewardWallet.id,
        type: "EARNED",
        amount: tx.rewardAmount,
        balance: newBalance,
        description: `Referral reward for bringing a new user`,
        reference: referralTxId,
      },
    }),
    prisma.referralTransaction.update({
      where: { id: referralTxId },
      data: { status: "AWARDED", awardedAt: new Date() },
    }),
  ]);

  // Send notification
  await prisma.notification.create({
    data: {
      userId: tx.referrerId,
      type: "REFERRAL_REWARD",
      title: "Referral Reward Earned!",
      body: `You earned GHS ${tx.rewardAmount} for your referral!`,
    },
  });

  return { newBalance, rewardAmount: tx.rewardAmount };
}
