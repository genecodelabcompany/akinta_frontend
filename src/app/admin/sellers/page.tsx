"use client";

import { useEffect, useState } from "react";
import { CheckCircle, XCircle, Clock, Store, Eye } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatDate } from "@/lib/utils/helpers";
import { Modal } from "@/components/ui/modal";

export default function AdminSellersPage() {
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("PENDING");
  const [total, setTotal] = useState(0);
  const [actionModal, setActionModal] = useState<{ seller: any; action: string } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [notes, setNotes] = useState("");

  const load = async (status: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/sellers?status=${status}`);
      const data = await res.json();
      setSellers(data.sellers ?? []);
      setTotal(data.total ?? 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(filter); }, [filter]);

  const handleAction = async () => {
    if (!actionModal) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/sellers/${actionModal.seller.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: actionModal.action, notes }),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? "Action failed", "error"); return; }
      toast(`Seller ${actionModal.action.toLowerCase()}d successfully`, "success");
      setActionModal(null);
      setNotes("");
      load(filter);
    } catch (_e) {
      toast("Action failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const filters = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Sellers</h1>
          <p className="text-slate-500 text-sm">{total} sellers found</p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              filter === f ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            {f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center h-48"><Spinner size="lg" /></div>
      ) : (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Seller</th>
                <th>Business</th>
                <th>Store</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sellers.length === 0 ? (
                <tr><td colSpan={7} className="text-center text-slate-400 py-10">No sellers found</td></tr>
              ) : sellers.map((seller: any) => (
                <tr key={seller.id}>
                  <td>
                    <div>
                      <p className="font-medium text-slate-900">{seller.user.firstName} {seller.user.lastName}</p>
                      <p className="text-xs text-slate-400">{seller.user.email}</p>
                    </div>
                  </td>
                  <td className="text-slate-700">{seller.businessName}</td>
                  <td>
                    {seller.store ? (
                      <span className="text-blue-600 text-sm">{seller.store.name}</span>
                    ) : <span className="text-slate-400 text-sm">—</span>}
                  </td>
                  <td><span className="badge badge-navy">{seller.subscription?.plan?.name ?? "Free"}</span></td>
                  <td><StatusBadge status={seller.verificationStatus} /></td>
                  <td className="text-slate-400 text-sm">{formatDate(seller.user.createdAt)}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      {seller.verificationStatus === "PENDING" && (
                        <>
                          <button
                            onClick={() => setActionModal({ seller, action: "APPROVE" })}
                            className="p-1.5 hover:bg-green-50 rounded-lg" title="Approve"
                          >
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          </button>
                          <button
                            onClick={() => setActionModal({ seller, action: "REJECT" })}
                            className="p-1.5 hover:bg-red-50 rounded-lg" title="Reject"
                          >
                            <XCircle className="w-4 h-4 text-red-500" />
                          </button>
                        </>
                      )}
                      {seller.verificationStatus === "APPROVED" && (
                        <button
                          onClick={() => setActionModal({ seller, action: "SUSPEND" })}
                          className="p-1.5 hover:bg-yellow-50 rounded-lg" title="Suspend"
                        >
                          <Clock className="w-4 h-4 text-yellow-500" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Action modal */}
      <Modal open={!!actionModal} onClose={() => setActionModal(null)} title={`${actionModal?.action} Seller`}>
        <div className="space-y-4">
          <div className="bg-slate-50 rounded-xl p-4">
            <p className="font-semibold text-slate-900">{actionModal?.seller?.businessName}</p>
            <p className="text-sm text-slate-500">{actionModal?.seller?.user?.email}</p>
          </div>
          <div>
            <label className="label">Notes (optional)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="input resize-none" rows={3} placeholder="Add notes for the seller..." />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setActionModal(null)} className="btn-outline btn flex-1">Cancel</button>
            <button
              onClick={handleAction}
              disabled={actionLoading}
              className={`btn flex-1 ${actionModal?.action === "APPROVE" ? "btn-primary" : "btn-danger"}`}
            >
              {actionLoading ? "Processing..." : `${actionModal?.action} Seller`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
