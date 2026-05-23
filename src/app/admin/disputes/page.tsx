"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Search, Eye, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toaster";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

const STATUS_TABS = ["ALL", "OPEN", "UNDER_REVIEW", "RESOLVED", "CLOSED"];

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("ALL");
  const [selected, setSelected] = useState<any>(null);
  const [resolution, setResolution] = useState("");
  const [saving, setSaving] = useState(false);

  const fetch_ = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (tab !== "ALL") params.set("status", tab);
    const r = await fetch(`/api/admin/disputes?${params}`);
    const data = await r.json();
    setDisputes(data.disputes ?? []);
    setLoading(false);
  };

  useEffect(() => { fetch_(); }, [tab]);

  const resolve = async (action: "RESOLVE_SELLER" | "RESOLVE_BUYER" | "CLOSE") => {
    if (!selected) return;
    setSaving(true);
    try {
      const r = await fetch(`/api/admin/disputes/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, resolution }),
      });
      if (!r.ok) { toast("Action failed", "error"); return; }
      toast("Dispute updated", "success");
      setSelected(null);
      fetch_();
    } catch (_e) {
      toast("Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Disputes</h1>
          <p className="text-slate-500 text-sm">Mediate and resolve order disputes</p>
        </div>
      </div>

      <div className="flex gap-1 flex-wrap">
        {STATUS_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${tab === t ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>
            {t.replace("_", " ").charAt(0) + t.replace("_", " ").slice(1).toLowerCase()}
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
                  <th>Order</th>
                  <th>Buyer</th>
                  <th>Seller</th>
                  <th>Reason</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {disputes.length === 0 && (
                  <tr><td colSpan={8} className="text-center py-12 text-slate-400">No disputes found</td></tr>
                )}
                {disputes.map((d: any) => (
                  <tr key={d.id}>
                    <td className="font-mono text-sm text-green-700">{d.order?.orderNumber}</td>
                    <td className="text-sm">{d.initiator?.firstName} {d.initiator?.lastName}</td>
                    <td className="text-sm">{d.respondent?.firstName} {d.respondent?.lastName}</td>
                    <td className="text-sm max-w-[150px] truncate">{d.reason}</td>
                    <td className="font-semibold">{formatCurrency(Number(d.order?.total ?? 0))}</td>
                    <td><StatusBadge status={d.status} /></td>
                    <td className="text-sm text-slate-500">{formatDate(d.createdAt, "short")}</td>
                    <td>
                      <button onClick={() => { setSelected(d); setResolution(d.resolution ?? ""); }} className="btn btn-sm btn-outline">
                        <Eye className="w-3 h-3" /> Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={`Dispute: ${selected?.order?.orderNumber}`} size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-xs text-slate-500 mb-1">Buyer</p>
                <p className="font-medium text-sm">{selected.initiator?.firstName} {selected.initiator?.lastName}</p>
                <p className="text-xs text-slate-400">{selected.initiator?.email}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-xs text-slate-500 mb-1">Seller</p>
                <p className="font-medium text-sm">{selected.respondent?.firstName} {selected.respondent?.lastName}</p>
                <p className="text-xs text-slate-400">{selected.respondent?.email}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Reason</p>
              <p className="text-sm bg-slate-50 rounded-xl p-3">{selected.reason}</p>
            </div>
            {selected.description && (
              <div>
                <p className="text-xs text-slate-500 mb-1">Description</p>
                <p className="text-sm bg-slate-50 rounded-xl p-3">{selected.description}</p>
              </div>
            )}
            <div>
              <label className="label">Resolution Notes</label>
              <textarea
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                rows={3}
                className="input resize-none"
                placeholder="Enter your resolution decision..."
              />
            </div>
            {["OPEN", "UNDER_REVIEW"].includes(selected.status) && (
              <div className="flex gap-3">
                <button onClick={() => resolve("RESOLVE_BUYER")} disabled={saving} className="btn btn-primary flex-1">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle className="w-4 h-4" /> Favor Buyer</>}
                </button>
                <button onClick={() => resolve("RESOLVE_SELLER")} disabled={saving} className="btn btn-outline flex-1">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle className="w-4 h-4" /> Favor Seller</>}
                </button>
                <button onClick={() => resolve("CLOSE")} disabled={saving} className="btn btn-outline">
                  <XCircle className="w-4 h-4 text-red-500" />
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
