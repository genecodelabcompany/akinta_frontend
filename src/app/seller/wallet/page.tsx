"use client";

import { useEffect, useState } from "react";
import { Wallet, ArrowDownLeft, ArrowUpRight, Shield, Loader2, Clock } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatDate } from "@/lib/utils/helpers";
import { Modal } from "@/components/ui/modal";

export default function SellerWalletPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [form, setForm] = useState({ amount: "", momoNumber: "", bankName: "", accountNumber: "", accountName: "", method: "momo" });

  useEffect(() => {
    fetch("/api/wallet").then((r) => r.json()).then(setData).finally(() => setLoading(false));
  }, []);

  const handleWithdraw = async () => {
    if (!form.amount || parseFloat(form.amount) < 10) {
      toast("Minimum withdrawal is GHS 10", "error");
      return;
    }
    setWithdrawing(true);
    try {
      const res = await fetch("/api/wallet?action=withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parseFloat(form.amount), momoNumber: form.momoNumber || undefined, bankName: form.bankName || undefined, accountNumber: form.accountNumber || undefined, accountName: form.accountName || undefined }),
      });
      const result = await res.json();
      if (!res.ok) { toast(result.error ?? "Withdrawal failed", "error"); return; }
      toast("Withdrawal request submitted! Processing in 1-2 business days.", "success");
      setWithdrawOpen(false);
      setLoading(true);
      fetch("/api/wallet").then((r) => r.json()).then(setData).finally(() => setLoading(false));
    } catch (_e) {
      toast("Withdrawal failed", "error");
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  const wallet = data?.wallet;
  const transactions = data?.transactions ?? [];
  const withdrawals = data?.withdrawals ?? [];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="page-title">Wallet & Payments</h1>
        <button onClick={() => setWithdrawOpen(true)} className="btn-primary btn">
          <ArrowUpRight className="w-4 h-4" /> Withdraw Funds
        </button>
      </div>

      {/* Balance cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="card border-2 border-green-200 bg-green-50">
          <div className="flex items-center gap-3 mb-2">
            <Wallet className="w-5 h-5 text-green-600" />
            <span className="text-sm font-medium text-green-700">Available Balance</span>
          </div>
          <p className="text-3xl font-bold text-green-800">GHS {Number(wallet?.balance ?? 0).toFixed(2)}</p>
          <p className="text-xs text-green-600 mt-1">Ready to withdraw</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="w-5 h-5 text-yellow-500" />
            <span className="text-sm font-medium text-slate-600">In Escrow</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">GHS {Number(wallet?.pendingBalance ?? 0).toFixed(2)}</p>
          <p className="text-xs text-slate-400 mt-1">Released after delivery</p>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="w-5 h-5 text-blue-500" />
            <span className="text-sm font-medium text-slate-600">Frozen</span>
          </div>
          <p className="text-3xl font-bold text-slate-900">GHS {Number(wallet?.frozenBalance ?? 0).toFixed(2)}</p>
          <p className="text-xs text-slate-400 mt-1">Under review</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Transactions */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Transaction History</h2>
          {transactions.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-8">No transactions yet</p>
          ) : (
            <div className="space-y-3">
              {transactions.map((tx: any) => (
                <div key={tx.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tx.type === "CREDIT" ? "bg-green-100" : "bg-red-100"}`}>
                      {tx.type === "CREDIT" ? <ArrowDownLeft className="w-4 h-4 text-green-600" /> : <ArrowUpRight className="w-4 h-4 text-red-500" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{tx.description ?? tx.type}</p>
                      <p className="text-xs text-slate-400">{formatDate(tx.createdAt, "relative")}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold text-sm ${tx.type === "CREDIT" ? "text-green-600" : "text-red-600"}`}>
                      {tx.type === "CREDIT" ? "+" : "-"}GHS {Number(tx.amount).toFixed(2)}
                    </p>
                    <p className="text-xs text-slate-400">Bal: GHS {Number(tx.balance).toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Withdrawals */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Withdrawal Requests</h2>
          {withdrawals.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-8">No withdrawal requests yet</p>
          ) : (
            <div className="space-y-3">
              {withdrawals.map((w: any) => (
                <div key={w.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-slate-900">GHS {Number(w.amount).toFixed(2)}</p>
                    <p className="text-xs text-slate-400">Net: GHS {Number(w.netAmount).toFixed(2)} · {formatDate(w.createdAt, "relative")}</p>
                  </div>
                  <StatusBadge status={w.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Withdraw modal */}
      <Modal open={withdrawOpen} onClose={() => setWithdrawOpen(false)} title="Withdraw Funds">
        <div className="space-y-5">
          <div className="bg-slate-50 rounded-xl p-4">
            <p className="text-sm text-slate-600">Available balance</p>
            <p className="text-2xl font-bold text-slate-900">GHS {Number(wallet?.balance ?? 0).toFixed(2)}</p>
            <p className="text-xs text-slate-400 mt-1">1.5% withdrawal fee applies</p>
          </div>

          <div>
            <label className="label">Amount (GHS)</label>
            <input type="number" className="input" value={form.amount} onChange={(e) => setForm({...form, amount: e.target.value})} placeholder="Minimum GHS 10" min="10" max={Number(wallet?.balance ?? 0)} />
          </div>

          <div>
            <label className="label">Withdrawal Method</label>
            <select className="input" value={form.method} onChange={(e) => setForm({...form, method: e.target.value})}>
              <option value="momo">Mobile Money</option>
              <option value="bank">Bank Transfer</option>
            </select>
          </div>

          {form.method === "momo" ? (
            <div>
              <label className="label">Mobile Money Number</label>
              <input className="input" value={form.momoNumber} onChange={(e) => setForm({...form, momoNumber: e.target.value})} placeholder="+233 24 000 0000" />
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="label">Bank Name</label>
                <input className="input" value={form.bankName} onChange={(e) => setForm({...form, bankName: e.target.value})} placeholder="e.g. GCB Bank" />
              </div>
              <div>
                <label className="label">Account Number</label>
                <input className="input" value={form.accountNumber} onChange={(e) => setForm({...form, accountNumber: e.target.value})} />
              </div>
              <div>
                <label className="label">Account Name</label>
                <input className="input" value={form.accountName} onChange={(e) => setForm({...form, accountName: e.target.value})} />
              </div>
            </div>
          )}

          {form.amount && (
            <div className="bg-green-50 rounded-xl p-3 text-sm">
              <div className="flex justify-between text-slate-600 mb-1">
                <span>Amount</span><span>GHS {parseFloat(form.amount || "0").toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600 mb-1">
                <span>Fee (1.5%)</span><span>- GHS {(parseFloat(form.amount || "0") * 0.015).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-semibold text-green-800 border-t border-green-200 pt-1 mt-1">
                <span>You receive</span><span>GHS {(parseFloat(form.amount || "0") * 0.985).toFixed(2)}</span>
              </div>
            </div>
          )}

          <button onClick={handleWithdraw} disabled={withdrawing} className="btn-primary btn w-full">
            {withdrawing ? <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</> : "Request Withdrawal"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
