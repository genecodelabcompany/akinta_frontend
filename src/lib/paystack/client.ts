import axios from "axios";
import crypto from "crypto";

const PAYSTACK_BASE = "https://api.paystack.co";
const SECRET_KEY = process.env.PAYSTACK_SECRET_KEY!;

const paystackClient = axios.create({
  baseURL: PAYSTACK_BASE,
  headers: {
    Authorization: `Bearer ${SECRET_KEY}`,
    "Content-Type": "application/json",
  },
});

export interface InitializePaymentParams {
  email: string;
  amount: number; // in kobo/pesewas (smallest unit × 100)
  reference: string;
  callbackUrl?: string;
  metadata?: Record<string, any>;
  channels?: string[];
}

export interface VerifyPaymentResponse {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
    amount: number;
    paid_at: string;
    channel: string;
    currency: string;
    metadata: any;
    customer: { email: string };
  };
}

export async function initializePayment(params: InitializePaymentParams) {
  const response = await paystackClient.post("/transaction/initialize", {
    email: params.email,
    amount: Math.round(params.amount * 100), // convert to pesewas
    reference: params.reference,
    callback_url: params.callbackUrl ?? `${process.env.NEXTAUTH_URL}/api/payments/callback`,
    metadata: params.metadata ?? {},
    currency: "GHS",
    channels: params.channels ?? ["card", "mobile_money", "bank"],
  });
  return response.data;
}

export async function verifyPayment(reference: string): Promise<VerifyPaymentResponse> {
  const response = await paystackClient.get(`/transaction/verify/${reference}`);
  return response.data;
}

export async function initiateTransfer(params: {
  amount: number;
  recipient: string;
  reason?: string;
  reference: string;
}) {
  const response = await paystackClient.post("/transfer", {
    source: "balance",
    amount: Math.round(params.amount * 100),
    recipient: params.recipient,
    reason: params.reason ?? "KINTA Payout",
    reference: params.reference,
    currency: "GHS",
  });
  return response.data;
}

export async function createTransferRecipient(params: {
  name: string;
  accountNumber: string;
  bankCode: string;
  currency?: string;
}) {
  const response = await paystackClient.post("/transferrecipient", {
    type: "ghipss",
    name: params.name,
    account_number: params.accountNumber,
    bank_code: params.bankCode,
    currency: params.currency ?? "GHS",
  });
  return response.data;
}

export function verifyWebhookSignature(body: string, signature: string): boolean {
  const hash = crypto
    .createHmac("sha512", SECRET_KEY)
    .update(body)
    .digest("hex");
  return hash === signature;
}

export async function listBanks() {
  const response = await paystackClient.get("/bank?currency=GHS");
  return response.data;
}

export default paystackClient;
