"use client";

import { useEffect, useState } from "react";
import { DollarSign, ShoppingBag, Users, TrendingUp } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from "recharts";
import { StatCard } from "@/components/ui/stat-card";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency } from "@/lib/utils/helpers";

const COLORS = ["#16A34A", "#0F172A", "#F59E0B", "#EF4444", "#3B82F6"];

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/analytics?days=${range}`)
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, [range]);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  const usersByRole = Object.entries(data?.usersByRole ?? {}).map(([name, value]) => ({ name, value }));
  const ordersByStatus = Object.entries(data?.ordersByStatus ?? {}).map(([name, value]) => ({
    name: name.charAt(0) + name.slice(1).toLowerCase(), value,
  }));

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Platform Analytics</h1>
          <p className="text-slate-500 text-sm">Business intelligence overview</p>
        </div>
        <div className="flex gap-2">
          {["7", "30", "90"].map((d) => (
            <button key={d} onClick={() => setRange(d)} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${range === d ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title={`GMV (${range}d)`} value={formatCurrency(data?.summary?.gmv ?? 0)} icon={<DollarSign className="w-5 h-5 text-green-600" />} iconBg="bg-green-100" />
        <StatCard title={`Revenue (${range}d)`} value={formatCurrency(data?.summary?.platformRevenue ?? 0)} icon={<TrendingUp className="w-5 h-5 text-blue-600" />} iconBg="bg-blue-100" />
        <StatCard title={`Orders (${range}d)`} value={data?.summary?.orders ?? 0} icon={<ShoppingBag className="w-5 h-5 text-yellow-600" />} iconBg="bg-yellow-100" />
        <StatCard title={`New Users (${range}d)`} value={data?.summary?.newUsers ?? 0} icon={<Users className="w-5 h-5 text-purple-600" />} iconBg="bg-purple-100" />
      </div>

      {/* Revenue chart */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-6">Daily GMV & Revenue</h2>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={data?.revenueByDay ?? []}>
            <defs>
              <linearGradient id="gmv" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#16A34A" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="day" tick={{ fontSize: 11 }} tickFormatter={(v) => new Date(v).toLocaleDateString("en", { month: "short", day: "numeric" })} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `GHS ${v}`} />
            <Tooltip formatter={(v: any, name) => [`GHS ${Number(v).toFixed(2)}`, name === "gmv" ? "GMV" : "Platform Revenue"]} />
            <Area type="monotone" dataKey="gmv" stroke="#16A34A" strokeWidth={2} fill="url(#gmv)" name="gmv" />
            <Area type="monotone" dataKey="revenue" stroke="#3B82F6" strokeWidth={2} fill="url(#rev)" name="revenue" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Orders by status */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Orders by Status</h2>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={ordersByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70}>
                {ordersByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Legend iconSize={10} />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Users by role */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Users by Role</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={usersByRole} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={80} />
              <Tooltip />
              <Bar dataKey="value" fill="#16A34A" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top metrics */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-slate-900">Key Metrics</h2>
          {[
            { label: "Escrow Held", value: formatCurrency(data?.summary?.escrowHeld ?? 0), color: "text-yellow-600" },
            { label: "Open Disputes", value: data?.summary?.openDisputes ?? 0, color: "text-red-600" },
            { label: "Pending Sellers", value: data?.summary?.pendingSellers ?? 0, color: "text-orange-600" },
            { label: "Pending Withdrawals", value: data?.summary?.pendingWithdrawals ?? 0, color: "text-blue-600" },
            { label: "Avg Order Value", value: formatCurrency(data?.summary?.avgOrderValue ?? 0), color: "text-green-600" },
          ].map((m) => (
            <div key={m.label} className="flex items-center justify-between">
              <span className="text-sm text-slate-500">{m.label}</span>
              <span className={`font-bold text-sm ${m.color}`}>{m.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
