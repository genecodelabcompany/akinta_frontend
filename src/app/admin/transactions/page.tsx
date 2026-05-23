"use client";

import { useEffect, useState } from "react";
import { Search, DollarSign } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

const TYPE_TABS = ["ALL", "COMMISSION", "ESCROW", "WITHDRAWAL", "WALLET"];

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("ALL");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/transactions?type=${tab}`)
      .then((r) => r.json())
      .then((d) => { setTransactions(d.transactions ?? []); setLoading(false); });
  }, [tab]);

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="text-slate-500 text-sm">Platform-wide financial transactions</p>
        </div>
      </div>

      <div className="flex gap-1 flex-wrap">
        {TYPE_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${tab === t ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>
            {t.charAt(0) + t.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Description</th>
                  <th>User / Entity</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 && (
                  <tr><td colSpan={6} className="text-center py-12 text-slate-400">No transactions found</td></tr>
                )}
                {transactions.map((tx: any) => (
                  <tr key={tx.id}>
                    <td>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        tx.type === "COMMISSION" ? "bg-green-100 text-green-700" :
                        tx.type === "ESCROW" ? "bg-yellow-100 text-yellow-700" :
                        tx.type === "WITHDRAWAL" ? "bg-blue-100 text-blue-700" :
                        "bg-slate-100 text-slate-700"
                      }`}>{tx.type}</span>
                    </td>
                    <td className="text-sm text-slate-600 max-w-[200px] truncate">{tx.description}</td>
                    <td className="text-sm">{tx.user?.email ?? tx.entityRef ?? "—"}</td>
                    <td className={`font-semibold ${tx.direction === "CREDIT" ? "text-green-700" : "text-red-700"}`}>
                      {tx.direction === "CREDIT" ? "+" : "-"}{formatCurrency(Number(tx.amount))}
                    </td>
                    <td><StatusBadge status={tx.status ?? "COMPLETED"} /></td>
                    <td className="text-sm text-slate-500">{formatDate(tx.createdAt, "short")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
