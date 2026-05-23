"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, ChevronRight, Package } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => { setOrders(d.orders ?? []); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>

      {orders.length === 0 ? (
        <div className="card empty-state py-16">
          <ShoppingBag className="w-12 h-12 text-slate-300 mb-3" />
          <p className="text-slate-500 mb-4">No orders yet</p>
          <Link href="/shop" className="btn btn-primary">Start Shopping</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order: any) => (
            <Link key={order.id} href={`/shop/orders/${order.id}`} className="card hover:shadow-md hover:border-green-300 transition-all block">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono text-sm font-bold text-green-700">{order.orderNumber}</span>
                    <StatusBadge status={order.status} />
                    <StatusBadge status={order.payment?.status ?? "PENDING"} />
                  </div>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {order.items?.slice(0, 3).map((item: any) => (
                      <div key={item.id} className="flex items-center gap-1.5">
                        {item.product?.images?.[0] ? (
                          <img src={item.product.images[0]} alt="" className="w-8 h-8 rounded-lg object-cover border border-slate-200" />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center"><Package className="w-3.5 h-3.5 text-slate-400" /></div>
                        )}
                        <span className="text-xs text-slate-600">{item.product?.name}</span>
                      </div>
                    ))}
                    {order.items?.length > 3 && (
                      <span className="text-xs text-slate-400">+{order.items.length - 3} more</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <span>{order.items?.length ?? 0} item(s)</span>
                    <span>{formatDate(order.createdAt, "short")}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="font-bold text-slate-900">{formatCurrency(Number(order.total))}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
