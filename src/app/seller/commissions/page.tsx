"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { DollarSign, Percent, TrendingDown } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

export default function SellerCommissionsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/seller/commissions")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Commissions</h1>
          <p className="text-slate-500 text-sm">Platform commission breakdown</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard title="Total Paid (30d)" value={formatCurrency(data?.summary?.total30d ?? 0)} icon={<DollarSign className="w-5 h-5 text-red-600" />} iconBg="bg-red-100" />
        <StatCard title="Effective Rate" value={`${(data?.summary?.effectiveRate ?? 0).toFixed(1)}%`} icon={<Percent className="w-5 h-5 text-orange-600" />} iconBg="bg-orange-100" />
        <StatCard title="All Time" value={formatCurrency(data?.summary?.totalAllTime ?? 0)} icon={<TrendingDown className="w-5 h-5 text-slate-600" />} iconBg="bg-slate-100" />
      </div>

      <div className="card border-blue-100 bg-blue-50">
        <p className="text-sm text-blue-700">
          KINTA charges a platform commission on each successful transaction. Rates vary by category (default 3%, Electronics 5%, Fashion 2%).
          Pro plan sellers receive discounted commission rates. All fees are transparently broken down per order.
        </p>
      </div>

      {data?.byMonth?.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Monthly Commission</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.byMonth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `GHS ${v}`} />
              <Tooltip formatter={(v: any) => [`GHS ${Number(v).toFixed(2)}`, "Commission"]} />
              <Bar dataKey="amount" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="card overflow-hidden p-0">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Order Value</th>
                <th>Rate</th>
                <th>Commission</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {(data?.transactions ?? []).length === 0 && (
                <tr><td colSpan={5} className="text-center py-12 text-slate-400">No commission records yet</td></tr>
              )}
              {(data?.transactions ?? []).map((tx: any) => (
                <tr key={tx.id}>
                  <td className="font-mono text-sm text-green-700">{tx.orderId}</td>
                  <td>{formatCurrency(Number(tx.orderAmount ?? 0))}</td>
                  <td>{(Number(tx.rateApplied ?? 0) * 100).toFixed(1)}%</td>
                  <td className="font-semibold text-red-600">-{formatCurrency(Number(tx.commissionAmount))}</td>
                  <td className="text-sm text-slate-500">{formatDate(tx.createdAt, "short")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
