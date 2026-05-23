"use client";

import { useEffect, useState } from "react";
import { Gift, Copy, Check, Users, DollarSign } from "lucide-react";
import { Spinner } from "@/components/ui/loading";
import { StatCard } from "@/components/ui/stat-card";
import { toast } from "@/components/ui/toaster";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

export default function CustomerReferralsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/referrals")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, []);

  const copyCode = () => {
    navigator.clipboard.writeText(data?.code?.code ?? "");
    setCopied(true);
    toast("Referral code copied!", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  const copyLink = () => {
    const link = `${window.location.origin}/signup?ref=${data?.code?.code}`;
    navigator.clipboard.writeText(link);
    toast("Referral link copied!", "success");
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Referral Program</h1>

      {/* Reward card */}
      <div className="card bg-gradient-to-br from-green-600 to-green-700 text-white">
        <div className="flex items-start gap-4">
          <Gift className="w-8 h-8 flex-shrink-0" />
          <div>
            <h2 className="font-bold text-xl mb-1">Earn GHS 5 per referral</h2>
            <p className="text-green-100 text-sm">Invite friends and earn when they sign up. Your friend also gets GHS 2 off their first order.</p>
          </div>
        </div>
        <div className="mt-4 flex gap-3">
          <div className="flex-1 bg-white/10 rounded-xl px-4 py-3">
            <p className="text-xs text-green-200 mb-0.5">Your Code</p>
            <p className="font-mono font-bold text-xl">{data?.code?.code ?? "—"}</p>
          </div>
          <button onClick={copyCode} className="bg-white text-green-700 font-bold px-4 rounded-xl hover:bg-green-50 transition-colors">
            {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
          </button>
        </div>
        <button onClick={copyLink} className="mt-3 text-sm text-green-200 hover:text-white underline">
          Copy shareable link
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Total Referrals" value={data?.stats?.total ?? 0} icon={<Users className="w-5 h-5 text-green-600" />} iconBg="bg-green-100" />
        <StatCard title="Earned" value={formatCurrency(data?.stats?.earned ?? 0)} icon={<DollarSign className="w-5 h-5 text-blue-600" />} iconBg="bg-blue-100" />
        <StatCard title="Pending" value={formatCurrency(data?.stats?.pending ?? 0)} icon={<Gift className="w-5 h-5 text-yellow-600" />} iconBg="bg-yellow-100" />
      </div>

      {/* History */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4">Referral History</h2>
        {data?.transactions?.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-8">No referrals yet. Share your code to get started!</p>
        ) : (
          <div className="space-y-3">
            {data?.transactions?.map((tx: any) => (
              <div key={tx.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-slate-900">{tx.referee?.firstName} {tx.referee?.lastName}</p>
                  <p className="text-xs text-slate-500">{formatDate(tx.createdAt, "short")}</p>
                </div>
                <div className="text-right">
                  <p className={`font-bold text-sm ${tx.status === "COMPLETED" ? "text-green-700" : "text-slate-400"}`}>
                    {tx.status === "COMPLETED" ? `+${formatCurrency(tx.referrerReward)}` : "Pending"}
                  </p>
                  <p className="text-xs text-slate-400">{tx.status}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
