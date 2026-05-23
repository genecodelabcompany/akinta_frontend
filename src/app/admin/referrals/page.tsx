"use client";

import { useEffect, useState } from "react";
import { Users, Gift, TrendingUp, Search } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

export default function AdminReferralsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch("/api/admin/referrals")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  const transactions = (data?.transactions ?? []).filter((t: any) =>
    !q || t.referrer?.email?.toLowerCase().includes(q.toLowerCase()) || t.referee?.firstName?.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Referral Program</h1>
          <p className="text-slate-500 text-sm">Track referral codes and reward payouts</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard title="Total Referrals" value={data?.summary?.total ?? 0} icon={<Users className="w-5 h-5 text-blue-600" />} iconBg="bg-blue-100" />
        <StatCard title="Awarded Rewards" value={formatCurrency(data?.summary?.totalAwarded ?? 0)} icon={<Gift className="w-5 h-5 text-green-600" />} iconBg="bg-green-100" />
        <StatCard title="Pending Rewards" value={formatCurrency(data?.summary?.totalPending ?? 0)} icon={<TrendingUp className="w-5 h-5 text-orange-600" />} iconBg="bg-orange-100" />
      </div>

      <div className="card overflow-hidden p-0">
        <div className="p-4 border-b border-slate-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search referrer email or referee name..."
              className="input pl-9"
            />
          </div>
        </div>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Referrer</th>
                <th>Referee</th>
                <th>Reward</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 && (
                <tr><td colSpan={5} className="text-center py-12 text-slate-400">No referral transactions found</td></tr>
              )}
              {transactions.map((t: any) => (
                <tr key={t.id}>
                  <td>
                    <div className="font-medium text-sm">{t.referrer?.firstName} {t.referrer?.lastName}</div>
                    <div className="text-xs text-slate-400">{t.referrer?.email}</div>
                  </td>
                  <td>
                    <div className="font-medium text-sm">{t.referee?.firstName} {t.referee?.lastName}</div>
                    <div className="text-xs text-slate-400">{t.referee?.email}</div>
                  </td>
                  <td className="font-semibold text-green-700">{formatCurrency(Number(t.rewardAmount))}</td>
                  <td>
                    <span className={`badge ${t.status === "AWARDED" ? "badge-green" : t.status === "EXPIRED" ? "badge-red" : "badge-yellow"}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="text-sm text-slate-500">{formatDate(t.createdAt, "short")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4">Active Referral Codes</h2>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Code</th>
                <th>Uses</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {(data?.codes ?? []).length === 0 && (
                <tr><td colSpan={5} className="text-center py-8 text-slate-400">No codes yet</td></tr>
              )}
              {(data?.codes ?? []).map((c: any) => (
                <tr key={c.id}>
                  <td>
                    <div className="text-sm">{c.user?.firstName} {c.user?.lastName}</div>
                    <div className="text-xs text-slate-400">{c.user?.email}</div>
                  </td>
                  <td><span className="font-mono text-sm bg-slate-100 px-2 py-0.5 rounded">{c.code}</span></td>
                  <td>{c.useCount}</td>
                  <td><span className={`badge ${c.isActive ? "badge-green" : "badge-gray"}`}>{c.isActive ? "Active" : "Disabled"}</span></td>
                  <td className="text-sm text-slate-500">{formatDate(c.createdAt, "short")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
