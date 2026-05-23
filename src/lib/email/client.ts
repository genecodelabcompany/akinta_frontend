import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.EMAIL_FROM ?? "noreply@kinta.africa";

export async function sendOrderConfirmation(to: string, order: any) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: `Order Confirmed - #${order.orderNumber} | KINTA`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
        <h1 style="color:#0F172A">KINTA</h1>
        <h2 style="color:#16A34A">Order Confirmed!</h2>
        <p>Hi ${order.customerName},</p>
        <p>Your order <strong>#${order.orderNumber}</strong> has been confirmed.</p>
        <div style="background:#F8FAFC;border-radius:8px;padding:16px;margin:16px 0">
          <p><strong>Total:</strong> GHS ${order.total}</p>
          <p><strong>Status:</strong> ${order.status}</p>
        </div>
        <p>Track your order at <a href="${process.env.NEXTAUTH_URL}/orders/${order.id}">KINTA</a></p>
        <hr style="border:none;border-top:1px solid #E2E8F0;margin:24px 0"/>
        <p style="color:#64748B;font-size:12px">KINTA - African Commerce OS</p>
      </div>
    `,
  });
}

export async function sendPaymentReceipt(to: string, payment: any) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: `Payment Received - GHS ${payment.amount} | KINTA`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
        <h1 style="color:#0F172A">KINTA</h1>
        <h2 style="color:#16A34A">Payment Received</h2>
        <p>Payment of <strong>GHS ${payment.amount}</strong> received successfully.</p>
        <p>Reference: ${payment.reference}</p>
        <p>Your funds are held securely in escrow until delivery is confirmed.</p>
      </div>
    `,
  });
}

export async function sendSellerApproval(to: string, sellerName: string, approved: boolean) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: `Seller Account ${approved ? "Approved" : "Rejected"} | KINTA`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
        <h1 style="color:#0F172A">KINTA</h1>
        <h2 style="color:${approved ? "#16A34A" : "#DC2626"}">${approved ? "Congratulations!" : "Application Update"}</h2>
        <p>Hi ${sellerName},</p>
        <p>${approved
          ? "Your seller account has been approved! You can now start listing products and accepting orders."
          : "We were unable to approve your seller account at this time. Please contact support for more information."
        }</p>
        ${approved ? `<a href="${process.env.NEXTAUTH_URL}/seller/dashboard" style="background:#16A34A;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block">Go to Dashboard</a>` : ""}
      </div>
    `,
  });
}

export async function sendPasswordReset(to: string, resetUrl: string) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: "Reset Your KINTA Password",
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
        <h1 style="color:#0F172A">KINTA</h1>
        <h2>Reset Your Password</h2>
        <p>Click the link below to reset your password. This link expires in 1 hour.</p>
        <a href="${resetUrl}" style="background:#16A34A;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block">Reset Password</a>
        <p style="color:#64748B;font-size:12px;margin-top:24px">If you didn't request this, please ignore this email.</p>
      </div>
    `,
  });
}

export async function sendWelcomeEmail(to: string, name: string, role: string) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: `Welcome to KINTA, ${name}!`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
        <h1 style="color:#0F172A">KINTA</h1>
        <h2 style="color:#16A34A">Welcome, ${name}!</h2>
        <p>You've joined Africa's commerce operating system as a <strong>${role.toLowerCase()}</strong>.</p>
        <a href="${process.env.NEXTAUTH_URL}" style="background:#16A34A;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block">Get Started</a>
      </div>
    `,
  });
}

export default resend;
