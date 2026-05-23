"use client";

import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, ShoppingBag, DollarSign, Package } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from "recharts";
import { StatCard } from "@/components/ui/stat-card";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency, calculatePercentageChange } from "@/lib/utils/helpers";

const COLORS = ["#16A34A", "#0F172A", "#F59E0B", "#EF4444", "#3B82F6", "#8B5CF6"];

export default function SellerAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/seller/analytics")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  const revenueChange = data?.summary ? calculatePercentageChange(data.summary.revenueThisMonth, data.summary.revenuePrevMonth) : 0;
  const ordersChange = data?.summary ? calculatePercentageChange(data.summary.ordersThisMonth, data.summary.ordersPrevMonth) : 0;

  const orderStatusData = Object.entries(data?.ordersByStatus ?? {}).map(([name, value]) => ({ name: name.charAt(0) + name.slice(1).toLowerCase(), value }));

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="text-slate-500 text-sm">Last 30 days performance</p>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Revenue (30 days)"
          value={formatCurrency(data?.summary?.revenueThisMonth ?? 0)}
          icon={<DollarSign className="w-5 h-5 text-green-600" />}
          iconBg="bg-green-100"
          change={revenueChange}
          changeLabel="vs prev 30d"
        />
        <StatCard
          title="Orders (30 days)"
          value={data?.summary?.ordersThisMonth ?? 0}
          icon={<ShoppingBag className="w-5 h-5 text-blue-600" />}
          iconBg="bg-blue-100"
          change={ordersChange}
          changeLabel="vs prev 30d"
        />
        <StatCard
          title="Top Product Revenue"
          value={formatCurrency(Number(data?.topProducts?.[0]?._sum?.total ?? 0))}
          icon={<Package className="w-5 h-5 text-yellow-600" />}
          iconBg="bg-yellow-100"
        />
        <StatCard
          title="Avg Order Value"
          value={data?.summary?.ordersThisMonth > 0 ? formatCurrency(data.summary.revenueThisMonth / data.summary.ordersThisMonth) : "GHS 0"}
          icon={<TrendingUp className="w-5 h-5 text-purple-600" />}
          iconBg="bg-purple-100"
        />
      </div>

      {/* Revenue chart */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-6">Daily Revenue (Last 30 Days)</h2>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={data?.revenueByDay ?? []}>
            <defs>
              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#16A34A" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="day" tick={{ fontSize: 11 }} tickFormatter={(v) => new Date(v).toLocaleDateString("en", { month: "short", day: "numeric" })} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `GHS ${v}`} />
            <Tooltip formatter={(v: any) => [`GHS ${Number(v).toFixed(2)}`, "Revenue"]} />
            <Area type="monotone" dataKey="revenue" stroke="#16A34A" strokeWidth={2} fill="url(#colorRevenue)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Top Products</h2>
          <div className="space-y-3">
            {(data?.topProducts ?? []).map((tp: any, i: number) => (
              <div key={tp.productId} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 text-xs flex items-center justify-center font-bold flex-shrink-0">{i + 1}</span>
                {tp.product?.images?.[0] ? (
                  <img src={tp.product.images[0]} alt="" className="w-10 h-10 rounded-lg object-cover border border-slate-200" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center"><Package className="w-4 h-4 text-slate-400" /></div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{tp.product?.name}</p>
                  <p className="text-xs text-slate-500">{tp._sum?.quantity ?? 0} sold</p>
                </div>
                <span className="font-semibold text-sm text-green-700">{formatCurrency(Number(tp._sum?.totalPrice ?? 0))}</span>
              </div>
            ))}
            {(data?.topProducts ?? []).length === 0 && <p className="text-slate-400 text-sm text-center py-4">No sales data yet</p>}
          </div>
        </div>

        {/* Orders by status */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Orders by Status</h2>
          {orderStatusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={orderStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {orderStatusData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-slate-400 text-sm text-center py-8">No orders data yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
