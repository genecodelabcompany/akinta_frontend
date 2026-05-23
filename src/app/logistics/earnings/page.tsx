"use client";

import { useEffect, useState } from "react";
import { DollarSign, TrendingUp, CheckCircle, Clock } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { StatCard } from "@/components/ui/stat-card";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

export default function LogisticsEarningsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/logistics/earnings")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Earnings</h1>
          <p className="text-slate-500 text-sm">Your delivery earnings overview</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Earnings" value={formatCurrency(data?.stats?.totalEarnings ?? 0)} icon={<DollarSign className="w-5 h-5 text-green-600" />} iconBg="bg-green-100" />
        <StatCard title="This Month" value={formatCurrency(data?.stats?.monthEarnings ?? 0)} icon={<TrendingUp className="w-5 h-5 text-blue-600" />} iconBg="bg-blue-100" />
        <StatCard title="Completed Jobs" value={data?.stats?.completedJobs ?? 0} icon={<CheckCircle className="w-5 h-5 text-purple-600" />} iconBg="bg-purple-100" />
        <StatCard title="Pending Payout" value={formatCurrency(data?.stats?.pendingPayout ?? 0)} icon={<Clock className="w-5 h-5 text-yellow-600" />} iconBg="bg-yellow-100" />
      </div>

      {/* Earnings chart */}
      {data?.earningsByDay?.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-6">Daily Earnings (Last 30 Days)</h2>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={data.earningsByDay}>
              <defs>
                <linearGradient id="earn" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16A34A" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} tickFormatter={(v) => new Date(v).toLocaleDateString("en", { month: "short", day: "numeric" })} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `GHS ${v}`} />
              <Tooltip formatter={(v: any) => [`GHS ${Number(v).toFixed(2)}`, "Earnings"]} />
              <Area type="monotone" dataKey="earnings" stroke="#16A34A" strokeWidth={2} fill="url(#earn)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent payouts */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4">Recent Completed Jobs</h2>
        {data?.recentJobs?.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-8">No completed jobs yet</p>
        ) : (
          <div className="space-y-3">
            {data?.recentJobs?.map((job: any) => (
              <div key={job.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div>
                  <p className="font-medium text-sm text-slate-900">{job.shipment?.order?.orderNumber}</p>
                  <p className="text-xs text-slate-500">{formatDate(job.deliveredAt ?? job.createdAt, "short")}</p>
                </div>
                <span className="font-bold text-green-700">{formatCurrency(Number(job.partnerEarnings ?? 0))}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
