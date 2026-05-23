"use client";

import { useEffect, useState } from "react";
import { Search, ShoppingBag } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

const STATUS_TABS = ["ALL", "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("ALL");
  const [search, setSearch] = useState("");

  const fetchOrders = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (tab !== "ALL") params.set("status", tab);
    if (search) params.set("q", search);
    fetch(`/api/orders?${params}`)
      .then((r) => r.json())
      .then((d) => { setOrders(d.orders ?? []); setLoading(false); });
  };

  useEffect(() => { fetchOrders(); }, [tab]);

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">All Orders</h1>
          <p className="text-slate-500 text-sm">Platform-wide order management</p>
        </div>
      </div>

      <div className="flex gap-1 flex-wrap">
        {STATUS_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${tab === t ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>
            {t.charAt(0) + t.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); fetchOrders(); }} className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" placeholder="Search order number..." />
        </div>
        <button type="submit" className="btn btn-outline">Search</button>
      </form>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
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
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-12 text-slate-400">No orders found</td></tr>
                )}
                {orders.map((order: any) => (
                  <tr key={order.id}>
                    <td className="font-mono text-sm font-bold text-green-700">{order.orderNumber}</td>
                    <td className="text-sm">{order.customer?.firstName} {order.customer?.lastName}</td>
                    <td className="text-sm">{order.items?.length ?? 0}</td>
                    <td className="font-semibold">{formatCurrency(Number(order.total))}</td>
                    <td><StatusBadge status={order.payment?.status ?? "PENDING"} /></td>
                    <td><StatusBadge status={order.status} /></td>
                    <td className="text-sm text-slate-500">{formatDate(order.createdAt, "short")}</td>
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
