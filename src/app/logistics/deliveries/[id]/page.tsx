"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MapPin, Phone, Package, Truck, CheckCircle, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

const JOB_ACTIONS: Record<string, { label: string; action: string; next: string }[]> = {
  PENDING: [{ label: "Accept Job", action: "ACCEPT", next: "ACCEPTED" }],
  ACCEPTED: [{ label: "Mark Picked Up", action: "PICKUP", next: "IN_TRANSIT" }],
  IN_TRANSIT: [
    { label: "Mark Delivered", action: "DELIVER", next: "DELIVERED" },
    { label: "Mark Failed", action: "FAIL", next: "FAILED" },
  ],
};

export default function DeliveryJobDetailPage() {
  const params = useParams();
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    fetch(`/api/logistics/${params.id}`)
      .then((r) => r.json())
      .then((d) => { setJob(d.job); setLoading(false); });
  }, [params.id]);

  const doAction = async (action: string) => {
    setActing(true);
    try {
      const r = await fetch(`/api/logistics/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!r.ok) { toast("Action failed", "error"); return; }
      toast("Status updated!", "success");
      const updated = await fetch(`/api/logistics/${params.id}`).then((r) => r.json());
      setJob(updated.job);
    } catch (_e) {
      toast("Failed", "error");
    } finally {
      setActing(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;
  if (!job) return <div className="card text-center py-16 text-slate-500">Job not found</div>;

  const actions = JOB_ACTIONS[job.status] ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/logistics" className="btn btn-sm btn-outline"><ArrowLeft className="w-4 h-4" /></Link>
        <div>
          <h1 className="page-title">Delivery Job</h1>
          <p className="text-slate-500 text-sm">{job.shipment?.order?.orderNumber}</p>
        </div>
        <div className="ml-auto"><StatusBadge status={job.status} /></div>
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        {/* Addresses */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-slate-900">Delivery Route</h2>
          <div className="space-y-3">
            <div className="flex gap-3">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <MapPin className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider">Pickup From</p>
                <p className="font-medium text-slate-900 text-sm">{job.shipment?.pickupAddress ?? "Store location"}</p>
              </div>
            </div>
            <div className="ml-4 w-px h-6 bg-slate-200" />
            <div className="flex gap-3">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <MapPin className="w-4 h-4 text-red-600" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider">Deliver To</p>
                <p className="font-medium text-slate-900 text-sm">{job.shipment?.deliveryAddress}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Earnings */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4">Job Details</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">Your Earnings</span>
              <span className="font-bold text-green-700 text-lg">{formatCurrency(Number(job.partnerEarnings ?? 0))}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">Order Value</span>
              <span className="font-medium">{formatCurrency(Number(job.shipment?.order?.total ?? 0))}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-slate-500">Assigned</span>
              <span className="text-sm">{formatDate(job.createdAt, "short")}</span>
            </div>
            {job.deliveredAt && (
              <div className="flex justify-between">
                <span className="text-sm text-slate-500">Delivered</span>
                <span className="text-sm">{formatDate(job.deliveredAt, "short")}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Customer */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-3">Customer Info</h2>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center font-bold text-green-700">
            {job.shipment?.order?.customer?.firstName?.[0]}
          </div>
          <div>
            <p className="font-medium text-slate-900">{job.shipment?.order?.customer?.firstName} {job.shipment?.order?.customer?.lastName}</p>
            {job.shipment?.order?.customer?.phone && (
              <a href={`tel:${job.shipment.order.customer.phone}`} className="flex items-center gap-1.5 text-sm text-green-600 hover:underline mt-1">
                <Phone className="w-3.5 h-3.5" />
                {job.shipment.order.customer.phone}
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2"><Package className="w-4 h-4" /> Items</h2>
        <div className="space-y-2">
          {job.shipment?.order?.items?.map((item: any) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-slate-700">{item.product?.name}</span>
              <span className="text-slate-500">×{item.quantity}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      {actions.length > 0 && (
        <div className="flex gap-3">
          {actions.map((a) => (
            <button
              key={a.action}
              onClick={() => doAction(a.action)}
              disabled={acting}
              className={`btn flex-1 ${a.action === "FAIL" ? "btn-outline text-red-600 border-red-200" : "btn-primary"}`}
            >
              {acting ? <Loader2 className="w-4 h-4 animate-spin" /> : a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
