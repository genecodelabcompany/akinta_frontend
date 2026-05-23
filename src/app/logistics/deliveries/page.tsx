"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Truck, MapPin, Clock, CheckCircle, XCircle } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

const STATUS_TABS = ["ALL", "PENDING", "ACCEPTED", "IN_TRANSIT", "DELIVERED", "FAILED"];

export default function LogisticsDeliveriesPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("ALL");

  const fetchJobs = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (tab !== "ALL") params.set("status", tab);
    fetch(`/api/logistics?${params}`)
      .then((r) => r.json())
      .then((d) => { setJobs(d.jobs ?? []); setLoading(false); });
  };

  useEffect(() => { fetchJobs(); }, [tab]);

  const acceptJob = async (jobId: string) => {
    try {
      await fetch(`/api/logistics/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ACCEPT" }),
      });
      toast("Job accepted!", "success");
      fetchJobs();
    } catch (_e) { toast("Failed to accept job", "error"); }
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Deliveries</h1>
          <p className="text-slate-500 text-sm">All your delivery assignments</p>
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
      ) : jobs.length === 0 ? (
        <div className="card empty-state py-16">
          <Truck className="w-12 h-12 text-slate-300 mb-3" />
          <p className="text-slate-500">No deliveries found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job: any) => (
            <div key={job.id} className="card">
              <div className="flex items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium text-slate-900">{job.shipment?.order?.orderNumber ?? `JOB-${job.id.slice(0, 8)}`}</span>
                    <StatusBadge status={job.status} />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2 text-sm text-slate-600">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="truncate">{job.shipment?.pickupAddress ?? "Pickup: Store"}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                      <span className="truncate">{job.shipment?.deliveryAddress}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-sm">
                    <span className="font-semibold text-green-700">Earn: {formatCurrency(Number(job.partnerEarnings ?? 0))}</span>
                    <span className="text-slate-400 flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{formatDate(job.createdAt, "relative")}</span>
                    {job.deliveredAt && <span className="text-green-600 flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" />Delivered {formatDate(job.deliveredAt, "relative")}</span>}
                  </div>
                </div>
                <div className="flex flex-col gap-2 flex-shrink-0">
                  {job.status === "PENDING" && (
                    <button onClick={() => acceptJob(job.id)} className="btn btn-sm btn-primary">Accept</button>
                  )}
                  <Link href={`/logistics/deliveries/${job.id}`} className="btn btn-sm btn-outline">Details</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
