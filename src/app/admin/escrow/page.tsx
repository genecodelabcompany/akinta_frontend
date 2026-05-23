"use client";

import { useEffect, useState } from "react";
import { Shield, Search, AlertCircle, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

const STATUS_TABS = ["ALL", "HELD", "RELEASED", "FROZEN", "REFUNDED"];

export default function AdminEscrowPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);

  const fetch_ = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (tab !== "ALL") params.set("status", tab);
    if (search) params.set("q", search);
    const r = await fetch(`/api/admin/escrow?${params}`);
    const data = await r.json();
    setTransactions(data.transactions ?? []);
    setLoading(false);
  };

  useEffect(() => { fetch_(); }, [tab]);

  const doAction = async (id: string, action: "RELEASE" | "FREEZE" | "REFUND") => {
    setActionId(id);
    try {
      const r = await fetch(`/api/admin/escrow/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!r.ok) { toast("Action failed", "error"); return; }
      toast(`Escrow ${action.toLowerCase()}d`, "success");
      fetch_();
    } catch (_e) {
      toast("Action failed", "error");
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Escrow Management</h1>
          <p className="text-slate-500 text-sm">Monitor and manage all escrow transactions</p>
        </div>
      </div>

      <div className="flex gap-1 flex-wrap">
        {STATUS_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${tab === t ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>
            {t.charAt(0) + t.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && fetch_()} className="input pl-9" placeholder="Search by order number..." />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Seller</th>
                  <th>Amount</th>
                  <th>Commission</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-12 text-slate-400">No escrow transactions found</td></tr>
                )}
                {transactions.map((tx: any) => (
                  <tr key={tx.id}>
                    <td className="font-mono text-sm text-green-700">{tx.order?.orderNumber ?? "—"}</td>
                    <td>
                      <div className="text-sm font-medium">{tx.seller?.businessName}</div>
                      <div className="text-xs text-slate-400">{tx.seller?.user?.email}</div>
                    </td>
                    <td className="font-semibold">{formatCurrency(Number(tx.amount))}</td>
                    <td className="text-sm text-slate-600">{formatCurrency(Number(tx.commission ?? 0))}</td>
                    <td><StatusBadge status={tx.status} /></td>
                    <td className="text-sm text-slate-500">{formatDate(tx.createdAt, "short")}</td>
                    <td>
                      <div className="flex gap-1">
                        {tx.status === "HELD" && (
                          <>
                            <button onClick={() => doAction(tx.id, "RELEASE")} disabled={actionId === tx.id} title="Release" className="p-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-700 transition-colors">
                              {actionId === tx.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                            </button>
                            <button onClick={() => doAction(tx.id, "FREEZE")} disabled={actionId === tx.id} title="Freeze" className="p-1.5 rounded-lg bg-yellow-50 hover:bg-yellow-100 text-yellow-700 transition-colors">
                              <AlertCircle className="w-4 h-4" />
                            </button>
                            <button onClick={() => doAction(tx.id, "REFUND")} disabled={actionId === tx.id} title="Refund" className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 transition-colors">
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {tx.status === "FROZEN" && (
                          <>
                            <button onClick={() => doAction(tx.id, "RELEASE")} disabled={actionId === tx.id} className="p-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-700 transition-colors">
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button onClick={() => doAction(tx.id, "REFUND")} disabled={actionId === tx.id} className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 transition-colors">
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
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
