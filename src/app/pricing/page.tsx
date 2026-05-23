import Link from "next/link";
import { PublicNavbar } from "@/components/layout/navbar";
import { Check, Zap, ArrowRight } from "lucide-react";

const plans = [
  {
    name: "Free",
    slug: "free",
    price: "GHS 0",
    period: "Forever",
    description: "Perfect for getting started",
    color: "border-slate-200",
    buttonClass: "btn-outline",
    features: [
      "Up to 20 products",
      "Basic analytics",
      "Standard checkout",
      "Email support",
      "1 staff account",
    ],
    limits: { products: "20", ai: "—", whatsapp: "—", sourcing: "—", staff: "1" },
  },
  {
    name: "Starter",
    slug: "starter",
    price: "GHS 49",
    period: "per month",
    description: "For growing businesses",
    color: "border-slate-200",
    buttonClass: "btn-outline",
    features: [
      "Up to 100 products",
      "AI product descriptions (50/mo)",
      "WhatsApp automation (200 msgs/mo)",
      "Advanced analytics",
      "Priority email support",
      "2 staff accounts",
    ],
    limits: { products: "100", ai: "50/mo", whatsapp: "200/mo", sourcing: "5/mo", staff: "2" },
  },
  {
    name: "Pro",
    slug: "pro",
    price: "GHS 149",
    period: "per month",
    description: "For serious sellers",
    color: "border-green-500 ring-2 ring-green-500",
    buttonClass: "btn-primary",
    badge: "Most Popular",
    features: [
      "Unlimited products",
      "AI tools (500 requests/mo)",
      "WhatsApp automation (2,000 msgs/mo)",
      "Full analytics + exports",
      "Sourcing tools (20 requests/mo)",
      "5 staff accounts",
      "Broadcast messaging",
      "Priority support",
    ],
    limits: { products: "Unlimited", ai: "500/mo", whatsapp: "2,000/mo", sourcing: "20/mo", staff: "5" },
  },
  {
    name: "Enterprise",
    slug: "enterprise",
    price: "Custom",
    period: "contact us",
    description: "For large businesses",
    color: "border-slate-900 bg-slate-900 text-white",
    buttonClass: "bg-white text-slate-900 hover:bg-slate-100 btn",
    textColor: "text-white",
    features: [
      "Unlimited everything",
      "Dedicated AI credits",
      "Unlimited WhatsApp automation",
      "API access",
      "Custom integrations",
      "Unlimited staff accounts",
      "Dedicated account manager",
      "SLA guarantee",
    ],
    limits: { products: "Unlimited", ai: "Unlimited", whatsapp: "Unlimited", sourcing: "Unlimited", staff: "Unlimited" },
  },
];

const faqs = [
  { q: "Can I change plans at any time?", a: "Yes, you can upgrade or downgrade your plan at any time. Changes take effect immediately and are prorated." },
  { q: "What payment methods do you accept?", a: "We accept all major credit/debit cards and mobile money via Paystack." },
  { q: "Is there a free trial?", a: "All paid plans come with a 14-day free trial. No credit card required." },
  { q: "What is the platform commission?", a: "KINTA charges a 3% commission on successful transactions, deducted automatically from escrow settlement." },
  { q: "How does escrow work?", a: "Customer payments are held securely until delivery is confirmed. Funds are then released to your wallet automatically." },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white">
      <PublicNavbar />

      <section className="py-20 text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h1 className="text-5xl font-bold text-slate-900 mb-4">Simple, Transparent Pricing</h1>
          <p className="text-xl text-slate-500">Start free. Scale as you grow. No hidden fees.</p>
        </div>
      </section>

      {/* Plans */}
      <section className="pb-20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl border-2 p-6 relative flex flex-col ${plan.color} ${plan.name === "Enterprise" ? "bg-slate-900 text-white" : "bg-white"}`}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                    {plan.badge}
                  </div>
                )}
                <div className="mb-6">
                  <h3 className={`text-lg font-bold mb-1 ${plan.name === "Enterprise" ? "text-white" : "text-slate-900"}`}>{plan.name}</h3>
                  <p className={`text-sm mb-4 ${plan.name === "Enterprise" ? "text-slate-300" : "text-slate-500"}`}>{plan.description}</p>
                  <div className="flex items-end gap-1">
                    <span className={`text-4xl font-black ${plan.name === "Enterprise" ? "text-white" : "text-slate-900"}`}>{plan.price}</span>
                    <span className={`text-sm pb-1 ${plan.name === "Enterprise" ? "text-slate-300" : "text-slate-400"}`}>/{plan.period}</span>
                  </div>
                </div>

                <ul className="space-y-3 mb-6 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className={`w-4 h-4 mt-0.5 flex-shrink-0 ${plan.name === "Enterprise" ? "text-green-400" : "text-green-500"}`} />
                      <span className={plan.name === "Enterprise" ? "text-slate-200" : "text-slate-600"}>{f}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.name === "Enterprise" ? "/contact" : `/signup?role=SELLER&plan=${plan.slug}`}
                  className={`btn text-center ${plan.buttonClass}`}
                >
                  {plan.name === "Enterprise" ? "Contact Sales" : "Get Started"}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature comparison */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-10">Feature Comparison</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 pr-4 font-semibold text-slate-700 w-1/3">Feature</th>
                  {plans.map((p) => (
                    <th key={p.name} className="text-center py-3 px-2 font-semibold text-slate-700">{p.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: "Products", key: "products" },
                  { label: "AI Requests/mo", key: "ai" },
                  { label: "WhatsApp Messages", key: "whatsapp" },
                  { label: "Sourcing Requests", key: "sourcing" },
                  { label: "Staff Accounts", key: "staff" },
                ].map((row) => (
                  <tr key={row.key} className="border-b border-slate-100">
                    <td className="py-3 pr-4 text-slate-600">{row.label}</td>
                    {plans.map((p) => (
                      <td key={p.name} className="py-3 px-2 text-center font-medium text-slate-800">
                        {(p.limits as any)[row.key]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Commission info */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4">
          <div className="card border-2 border-green-100 bg-green-50">
            <div className="flex items-start gap-4">
              <Zap className="w-8 h-8 text-green-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-xl font-bold text-green-900 mb-2">Platform Commission</h3>
                <p className="text-green-700 mb-4">KINTA charges a <strong>3% transaction commission</strong> on all successful orders, automatically deducted from escrow settlement. This powers our infrastructure, AI tools, and fraud protection.</p>
                <ul className="text-sm text-green-700 space-y-1">
                  <li>• Category-specific rates apply (Electronics: 5%, Fashion: 2%)</li>
                  <li>• Pro and Enterprise sellers get discounted commission rates</li>
                  <li>• Transparent fee breakdowns in every payout statement</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-10">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((faq) => (
              <div key={faq.q} className="card">
                <h3 className="font-semibold text-slate-900 mb-2">{faq.q}</h3>
                <p className="text-slate-600 text-sm">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-green-600 text-center text-white">
        <h2 className="text-3xl font-bold mb-4">Start Selling Today — Free</h2>
        <p className="text-green-100 mb-8">No credit card required. Upgrade when you&apos;re ready.</p>
        <Link href="/signup?role=SELLER" className="btn btn-lg bg-white text-green-700 hover:bg-green-50">
          Create Free Seller Account <ArrowRight className="w-5 h-5" />
        </Link>
      </section>
    </div>
  );
}
