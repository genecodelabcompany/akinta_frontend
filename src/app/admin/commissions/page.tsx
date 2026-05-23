"use client";

import { useEffect, useState } from "react";
import { DollarSign, TrendingUp, BarChart2, Settings } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { StatCard } from "@/components/ui/stat-card";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

export default function AdminCommissionsPage() {
  const [data, setData] = useState<any>(null);
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingRule, setEditingRule] = useState<any>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/commissions").then((r) => r.json()),
      fetch("/api/admin/commission-rules").then((r) => r.json()),
    ]).then(([commData, rulesData]) => {
      setData(commData);
      setRules(rulesData.rules ?? []);
      setLoading(false);
    });
  }, []);

  const saveRule = async (rule: any) => {
    try {
      const r = await fetch(`/api/admin/commission-rules/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rule),
      });
      if (!r.ok) { toast("Save failed", "error"); return; }
      toast("Rule saved!", "success");
      setEditingRule(null);
      const updated = await fetch("/api/admin/commission-rules").then((r) => r.json());
      setRules(updated.rules ?? []);
    } catch (_e) { toast("Failed", "error"); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Commissions</h1>
          <p className="text-slate-500 text-sm">Platform revenue and commission management</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard title="Revenue (30d)" value={formatCurrency(data?.summary?.revenue30d ?? 0)} icon={<DollarSign className="w-5 h-5 text-green-600" />} iconBg="bg-green-100" />
        <StatCard title="Transactions (30d)" value={data?.summary?.count30d ?? 0} icon={<BarChart2 className="w-5 h-5 text-blue-600" />} iconBg="bg-blue-100" />
        <StatCard title="All-Time Revenue" value={formatCurrency(data?.summary?.totalRevenue ?? 0)} icon={<TrendingUp className="w-5 h-5 text-purple-600" />} iconBg="bg-purple-100" />
      </div>

      {data?.byMonth?.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Monthly Commission Revenue</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.byMonth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `GHS ${v}`} />
              <Tooltip formatter={(v: any) => [`GHS ${Number(v).toFixed(2)}`, "Revenue"]} />
              <Bar dataKey="revenue" fill="#16A34A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Commission rules */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><Settings className="w-4 h-4" /> Commission Rules</h2>
        <div className="space-y-3">
          {rules.map((rule: any) => (
            <div key={rule.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
              {editingRule?.id === rule.id ? (
                <div className="flex-1 flex gap-3 items-center">
                  <input value={editingRule.name} onChange={(e) => setEditingRule({ ...editingRule, name: e.target.value })} className="input flex-1 text-sm" />
                  <input type="number" step="0.001" value={editingRule.percentage} onChange={(e) => setEditingRule({ ...editingRule, percentage: parseFloat(e.target.value) })} className="input w-24 text-sm" />
                  <button onClick={() => saveRule(editingRule)} className="btn btn-sm btn-primary">Save</button>
                  <button onClick={() => setEditingRule(null)} className="btn btn-sm btn-outline">Cancel</button>
                </div>
              ) : (
                <>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-slate-900">{rule.name}</p>
                    <p className="text-xs text-slate-500">{rule.ruleType} · Priority {rule.priority}</p>
                  </div>
                  <span className="font-bold text-green-700">{(Number(rule.percentage) * 100).toFixed(1)}%</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${rule.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
                    {rule.isActive ? "Active" : "Inactive"}
                  </span>
                  <button onClick={() => setEditingRule({ ...rule })} className="btn btn-sm btn-outline">Edit</button>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
