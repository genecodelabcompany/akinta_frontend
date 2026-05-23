"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package, Search, Filter, ChevronRight, ArrowUpRight } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

const STATUS_TABS = ["ALL", "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (activeTab !== "ALL") params.set("status", activeTab);
    const r = await fetch(`/api/seller/orders?${params}`);
    const data = await r.json();
    setOrders(data.orders ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchOrders(); }, [activeTab]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); fetchOrders(); };

  const updateStatus = async (orderId: string, status: string) => {
    setUpdatingId(orderId);
    try {
      const r = await fetch(`/api/seller/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!r.ok) { toast("Update failed", "error"); return; }
      toast(`Order marked as ${status.toLowerCase()}`, "success");
      fetchOrders();
    } catch (_e) {
      toast("Update failed", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const nextStatus: Record<string, string> = {
    PENDING: "CONFIRMED",
    CONFIRMED: "PROCESSING",
    PROCESSING: "SHIPPED",
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Orders</h1>
          <p className="text-slate-500 text-sm">Manage and fulfil customer orders</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 flex-wrap">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeTab === tab ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-400"}`}
          >
            {tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" placeholder="Search order number..." />
        </div>
        <button type="submit" className="btn btn-outline"><Filter className="w-4 h-4" /> Filter</button>
      </form>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : orders.length === 0 ? (
        <div className="card empty-state py-16">
          <Package className="w-12 h-12 text-slate-300 mb-3" />
          <p className="text-slate-500">No orders found</p>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order: any) => (
                  <tr key={order.id}>
                    <td className="font-mono text-sm font-semibold text-green-700">{order.orderNumber}</td>
                    <td>
                      <div className="text-sm font-medium">{order.customer?.firstName} {order.customer?.lastName}</div>
                      <div className="text-xs text-slate-400">{order.customer?.email}</div>
                    </td>
                    <td className="text-sm">{order.items?.length ?? 0} item(s)</td>
                    <td className="font-semibold">{formatCurrency(Number(order.total))}</td>
                    <td className="text-sm text-slate-500">{formatDate(order.createdAt, "short")}</td>
                    <td><StatusBadge status={order.status} /></td>
                    <td>
                      <div className="flex items-center gap-2">
                        {nextStatus[order.status] && (
                          <button
                            onClick={() => updateStatus(order.id, nextStatus[order.status])}
                            disabled={updatingId === order.id}
                            className="btn btn-sm btn-primary text-xs"
                          >
                            {updatingId === order.id ? <Spinner size="sm" /> : `Mark ${nextStatus[order.status].toLowerCase()}`}
                          </button>
                        )}
                        <Link href={`/seller/orders/${order.id}`} className="btn btn-sm btn-outline">
                          <ChevronRight className="w-3 h-3" />
                        </Link>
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
