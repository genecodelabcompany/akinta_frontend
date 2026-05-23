"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Truck, CheckCircle, DollarSign, Clock, MapPin, ArrowRight, Package } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatDate } from "@/lib/utils/helpers";

export default function LogisticsDashboardPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ pending: 0, completed: 0, earnings: 0, rating: 0 });

  useEffect(() => {
    fetch("/api/logistics")
      .then((r) => r.json())
      .then((data) => {
        setJobs(data.jobs ?? []);
        setStats(data.stats ?? {});
      })
      .finally(() => setLoading(false));
  }, []);

  const acceptJob = async (jobId: string) => {
    try {
      await fetch(`/api/logistics/${jobId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "ACCEPT" }) });
      toast("Job accepted!", "success");
      setJobs(jobs.map((j) => j.id === jobId ? { ...j, status: "ACCEPTED" } : j));
    } catch (_e) { toast("Failed to accept job", "error"); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Deliveries Dashboard</h1>
          <p className="text-slate-500 text-sm">Your delivery overview</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Pending Jobs" value={stats.pending} icon={<Clock className="w-5 h-5 text-yellow-600" />} iconBg="bg-yellow-100" />
        <StatCard title="Completed" value={stats.completed} icon={<CheckCircle className="w-5 h-5 text-green-600" />} iconBg="bg-green-100" />
        <StatCard title="Total Earnings" value={`GHS ${(stats.earnings ?? 0).toFixed(2)}`} icon={<DollarSign className="w-5 h-5 text-blue-600" />} iconBg="bg-blue-100" />
        <StatCard title="Rating" value={`${(stats.rating ?? 0).toFixed(1)} ★`} icon={<Truck className="w-5 h-5 text-purple-600" />} iconBg="bg-purple-100" />
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-900">Delivery Jobs</h2>
          <Link href="/logistics/deliveries" className="text-sm text-green-600 hover:underline flex items-center gap-1">
            All deliveries <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {jobs.length === 0 ? (
          <div className="empty-state py-10">
            <Truck className="w-12 h-12 text-slate-300 mb-3" />
            <p className="text-slate-500">No delivery jobs assigned yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job: any) => (
              <div key={job.id} className="border border-slate-200 rounded-xl p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-medium text-slate-900">{job.shipment?.order?.orderNumber ?? `JOB-${job.id.slice(0, 8)}`}</span>
                      <StatusBadge status={job.status} />
                    </div>
                    <div className="space-y-1 text-sm text-slate-600">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-green-500 flex-shrink-0" />
                        <span className="truncate">Pickup: {job.shipment?.pickupAddress}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-red-500 flex-shrink-0" />
                        <span className="truncate">Deliver: {job.shipment?.deliveryAddress}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 mt-3 text-sm">
                      <span className="font-semibold text-green-700">Earn: GHS {Number(job.partnerEarnings ?? 0).toFixed(2)}</span>
                      <span className="text-slate-400">{formatDate(job.createdAt, "relative")}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    {job.status === "PENDING" && (
                      <button onClick={() => acceptJob(job.id)} className="btn-primary btn-sm btn">Accept</button>
                    )}
                    <Link href={`/logistics/deliveries/${job.id}`} className="btn-outline btn-sm btn">Details</Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
