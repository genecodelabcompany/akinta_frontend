"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Zap, Crown, ArrowRight } from "lucide-react";
import { Spinner } from "@/components/ui/loading";
import { formatDate } from "@/lib/utils/helpers";
import { toast } from "@/components/ui/toaster";

export default function SellerSubscriptionPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/seller/subscription")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  const sub = data?.subscription;
  const plan = sub?.plan;
  const allPlans = data?.plans ?? [];

  const upgrade = async (planId: string) => {
    try {
      const r = await fetch("/api/seller/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const d = await r.json();
      if (!r.ok) { toast(d.error ?? "Failed", "error"); return; }
      toast("Subscription updated!", "success");
      setData({ ...data, subscription: d.subscription });
    } catch (_e) { toast("Failed to update subscription", "error"); }
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Subscription</h1>
          <p className="text-slate-500 text-sm">Manage your KINTA plan</p>
        </div>
      </div>

      {/* Current plan */}
      {sub && (
        <div className="card border-2 border-green-300 bg-green-50">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <Crown className="w-6 h-6 text-green-700" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="font-bold text-green-900 text-lg">{plan?.name} Plan</h2>
                <span className="px-2 py-0.5 bg-green-200 text-green-800 text-xs font-bold rounded-full">{sub.status}</span>
              </div>
              <p className="text-sm text-green-700">{plan?.description}</p>
              <div className="flex gap-6 mt-3 text-sm text-green-700">
                <span>Renews: {formatDate(sub.currentPeriodEnd, "short")}</span>
                {plan?.monthlyPrice > 0 && <span>GHS {plan.monthlyPrice}/month</span>}
                {plan?.monthlyPrice === 0 && plan?.slug !== "enterprise" && <span className="font-semibold">Free forever</span>}
              </div>
            </div>
          </div>

          {/* Usage */}
          <div className="mt-4 pt-4 border-t border-green-200 grid sm:grid-cols-3 gap-4">
            {[
              { label: "AI Requests", used: data?.usage?.aiRequests ?? 0, max: plan?.maxAiRequests },
              { label: "WhatsApp Msgs", used: data?.usage?.whatsappMessages ?? 0, max: plan?.maxWhatsappMessages },
              { label: "Products", used: data?.usage?.products ?? 0, max: plan?.maxProducts },
            ].map((u) => (
              <div key={u.label}>
                <div className="flex justify-between text-xs text-green-700 mb-1">
                  <span>{u.label}</span>
                  <span>{u.used} / {u.max === null ? "∞" : (u.max === 0 ? "—" : u.max)}</span>
                </div>
                {u.max !== null && u.max > 0 && (
                  <div className="h-1.5 bg-green-200 rounded-full overflow-hidden">
                    <div className="h-full bg-green-600 rounded-full" style={{ width: `${Math.min(100, (u.used / u.max) * 100)}%` }} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Plan cards */}
      <h2 className="font-semibold text-slate-900">Available Plans</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {allPlans.map((p: any) => {
          const isCurrent = p.id === plan?.id;
          return (
            <div key={p.id} className={`card border-2 relative flex flex-col ${isCurrent ? "border-green-400" : "border-slate-200"} ${p.isPopular ? "ring-2 ring-green-400" : ""}`}>
              {p.isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">Popular</div>
              )}
              {isCurrent && (
                <div className="absolute -top-3 right-3 bg-green-700 text-white text-xs font-bold px-3 py-1 rounded-full">Current</div>
              )}
              <div className="mb-4">
                <h3 className="font-bold text-slate-900">{p.name}</h3>
                <p className="text-sm text-slate-500 mb-2">{p.description}</p>
                <div className="flex items-end gap-1">
                  <span className="text-3xl font-black text-slate-900">{p.monthlyPrice === 0 && p.slug !== "enterprise" ? "Free" : p.slug === "enterprise" ? "Custom" : `GHS ${p.monthlyPrice}`}</span>
                  {p.monthlyPrice > 0 && <span className="text-xs text-slate-400 pb-1">/mo</span>}
                </div>
              </div>
              <ul className="space-y-2 flex-1 mb-4">
                {(p.features ?? []).map((f: string) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-slate-600">
                    <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              {p.slug === "enterprise" ? (
                <Link href="/contact" className="btn btn-outline text-center text-sm">Contact Sales</Link>
              ) : isCurrent ? (
                <div className="btn btn-outline text-center text-sm opacity-50 cursor-default">Current Plan</div>
              ) : (
                <button onClick={() => upgrade(p.id)} className="btn btn-primary text-sm">
                  {Number(p.monthlyPrice) > Number(plan?.monthlyPrice ?? 0) ? "Upgrade" : "Downgrade"} <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
