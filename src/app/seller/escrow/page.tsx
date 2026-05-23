"use client";

import { useEffect, useState } from "react";
import { Shield, DollarSign, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

export default function SellerEscrowPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/seller/escrow")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Escrow</h1>
          <p className="text-slate-500 text-sm">Your escrow protected transactions</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard title="Held" value={formatCurrency(data?.summary?.held ?? 0)} icon={<Clock className="w-5 h-5 text-yellow-600" />} iconBg="bg-yellow-100" />
        <StatCard title="Released" value={formatCurrency(data?.summary?.released ?? 0)} icon={<CheckCircle className="w-5 h-5 text-green-600" />} iconBg="bg-green-100" />
        <StatCard title="In Dispute" value={formatCurrency(data?.summary?.frozen ?? 0)} icon={<AlertCircle className="w-5 h-5 text-red-600" />} iconBg="bg-red-100" />
      </div>

      {/* Escrow info */}
      <div className="card border-green-200 bg-green-50">
        <div className="flex gap-4">
          <Shield className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-green-900">How KINTA Escrow Works</h3>
            <p className="text-sm text-green-700 mt-1">Customer payments are held securely until delivery is confirmed. Funds are automatically released to your wallet. You earn after 1% escrow fee is deducted.</p>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Amount</th>
                <th>Escrow Fee</th>
                <th>Net Amount</th>
                <th>Status</th>
                <th>Created</th>
                <th>Released</th>
              </tr>
            </thead>
            <tbody>
              {(data?.transactions ?? []).length === 0 && (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">No escrow transactions yet</td></tr>
              )}
              {(data?.transactions ?? []).map((tx: any) => (
                <tr key={tx.id}>
                  <td className="font-mono text-sm text-green-700">{tx.order?.orderNumber}</td>
                  <td className="font-semibold">{formatCurrency(Number(tx.amount))}</td>
                  <td className="text-sm text-slate-500">{formatCurrency(Number(tx.feeAmount ?? 0))}</td>
                  <td className="font-semibold text-green-700">{formatCurrency(Number(tx.netAmount ?? tx.amount))}</td>
                  <td><StatusBadge status={tx.status} /></td>
                  <td className="text-sm text-slate-500">{formatDate(tx.createdAt, "short")}</td>
                  <td className="text-sm text-slate-500">{tx.releasedAt ? formatDate(tx.releasedAt, "short") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
