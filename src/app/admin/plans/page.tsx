"use client";

import { useEffect, useState } from "react";
import { Crown, Edit2, Loader2, Plus, Check } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const fetchPlans = () => {
    setLoading(true);
    fetch("/api/admin/plans")
      .then((r) => r.json())
      .then((d) => { setPlans(d.plans ?? []); setLoading(false); });
  };

  useEffect(() => { fetchPlans(); }, []);

  const save = async () => {
    setSaving(true);
    try {
      const method = editing.id ? "PATCH" : "POST";
      const url = editing.id ? `/api/admin/plans/${editing.id}` : "/api/admin/plans";
      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      if (!r.ok) { toast("Save failed", "error"); return; }
      toast("Plan saved!", "success");
      setEditing(null);
      fetchPlans();
    } catch (_e) {
      toast("Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Subscription Plans</h1>
          <p className="text-slate-500 text-sm">Manage pricing and feature limits</p>
        </div>
        <button onClick={() => setEditing({ name: "", slug: "", monthlyPrice: 0, maxProducts: 0, maxAiRequests: 0, isActive: true, features: [] })} className="btn btn-primary">
          <Plus className="w-4 h-4" /> New Plan
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((plan: any) => (
          <div key={plan.id} className={`card border-2 relative ${plan.isPopular ? "border-green-400" : "border-slate-200"}`}>
            {plan.isPopular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">Popular</div>
            )}
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-bold text-slate-900">{plan.name}</h3>
                <p className="text-sm text-slate-500">{plan.description}</p>
              </div>
              <button onClick={() => setEditing(plan)} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
                <Edit2 className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="text-3xl font-black text-slate-900 mb-4">
              {plan.slug === "enterprise" ? "Custom" : plan.monthlyPrice === 0 ? "Free" : `GHS ${plan.monthlyPrice}`}
              {plan.monthlyPrice > 0 && <span className="text-sm font-normal text-slate-400">/mo</span>}
            </div>
            <div className="space-y-2 text-sm">
              {[
                { label: "Products", val: plan.maxProducts === null ? "Unlimited" : plan.maxProducts === 0 ? "—" : plan.maxProducts },
                { label: "AI Requests", val: plan.maxAiRequests === null ? "Unlimited" : plan.maxAiRequests === 0 ? "—" : `${plan.maxAiRequests}/mo` },
                { label: "WhatsApp", val: plan.maxWhatsappMessages === null ? "Unlimited" : plan.maxWhatsappMessages === 0 ? "—" : `${plan.maxWhatsappMessages}/mo` },
                { label: "Staff", val: plan.maxStaffAccounts === null ? "Unlimited" : plan.maxStaffAccounts },
              ].map((row) => (
                <div key={row.label} className="flex justify-between text-slate-600">
                  <span>{row.label}</span>
                  <span className="font-medium">{String(row.val)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100">
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${plan.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
                {plan.isActive ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Subscribers count */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4">Subscriber Breakdown</h2>
        <div className="grid sm:grid-cols-4 gap-4">
          {plans.map((plan: any) => (
            <div key={plan.id} className="text-center p-4 bg-slate-50 rounded-xl">
              <p className="text-2xl font-bold text-slate-900">{plan._count?.subscriptions ?? 0}</p>
              <p className="text-sm text-slate-500">{plan.name}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Edit modal */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit Plan" : "New Plan"} size="lg">
        {editing && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Name</label>
                <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Slug</label>
                <input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} className="input" />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Monthly Price (GHS)</label>
                <input type="number" value={editing.monthlyPrice} onChange={(e) => setEditing({ ...editing, monthlyPrice: parseFloat(e.target.value) })} className="input" />
              </div>
              <div>
                <label className="label">Max Products (empty = unlimited)</label>
                <input type="number" value={editing.maxProducts ?? ""} onChange={(e) => setEditing({ ...editing, maxProducts: e.target.value ? parseInt(e.target.value) : null })} className="input" placeholder="null = unlimited" />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Max AI Requests/mo</label>
                <input type="number" value={editing.maxAiRequests ?? ""} onChange={(e) => setEditing({ ...editing, maxAiRequests: e.target.value ? parseInt(e.target.value) : null })} className="input" />
              </div>
              <div>
                <label className="label">Max WhatsApp Msgs/mo</label>
                <input type="number" value={editing.maxWhatsappMessages ?? ""} onChange={(e) => setEditing({ ...editing, maxWhatsappMessages: e.target.value ? parseInt(e.target.value) : null })} className="input" />
              </div>
            </div>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editing.isActive} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} className="w-4 h-4 rounded" />
                <span className="text-sm">Active</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editing.isPopular ?? false} onChange={(e) => setEditing({ ...editing, isPopular: e.target.checked })} className="w-4 h-4 rounded" />
                <span className="text-sm">Popular badge</span>
              </label>
            </div>
            <button onClick={save} disabled={saving} className="btn btn-primary w-full">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4" /> Save Plan</>}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
