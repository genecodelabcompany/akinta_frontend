"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Package, MapPin, Truck, CreditCard, AlertCircle, ChevronDown } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

const STATUS_ACTIONS: Record<string, { label: string; next: string; variant: string }> = {
  PENDING: { label: "Confirm Order", next: "CONFIRMED", variant: "btn-primary" },
  CONFIRMED: { label: "Mark Processing", next: "PROCESSING", variant: "btn-primary" },
  PROCESSING: { label: "Mark Shipped", next: "SHIPPED", variant: "btn-primary" },
};

export default function SellerOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState("");

  useEffect(() => {
    fetch(`/api/seller/orders/${params.id}`)
      .then((r) => r.json())
      .then((d) => { setOrder(d.order); setLoading(false); });
  }, [params.id]);

  const updateStatus = async (next: string) => {
    setUpdating(true);
    try {
      const r = await fetch(`/api/seller/orders/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next, trackingNumber }),
      });
      const data = await r.json();
      if (!r.ok) { toast(data.error ?? "Failed", "error"); return; }
      setOrder(data.order);
      toast("Order updated!", "success");
    } catch (_e) {
      toast("Failed to update", "error");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;
  if (!order) return <div className="card text-center py-16 text-slate-500">Order not found</div>;

  const action = STATUS_ACTIONS[order.status];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/seller/orders" className="btn btn-sm btn-outline"><ArrowLeft className="w-4 h-4" /></Link>
        <div>
          <h1 className="page-title">Order {order.orderNumber}</h1>
          <p className="text-slate-500 text-sm">{formatDate(order.createdAt, "long")}</p>
        </div>
        <div className="ml-auto"><StatusBadge status={order.status} /></div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main */}
        <div className="lg:col-span-2 space-y-6">
          {/* Items */}
          <div className="card">
            <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Package className="w-4 h-4 text-green-600" /> Order Items
            </h2>
            <div className="space-y-3">
              {order.items?.map((item: any) => (
                <div key={item.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
                  <div className="w-12 h-12 bg-white rounded-lg border border-slate-200 overflow-hidden flex-shrink-0">
                    {item.product?.images?.[0] ? (
                      <img src={item.product.images[0]} alt={item.product.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center"><Package className="w-5 h-5 text-slate-300" /></div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900 text-sm">{item.product?.name}</p>
                    {item.variantName && <p className="text-xs text-slate-500">{item.variantName}</p>}
                    <p className="text-xs text-slate-400">Qty: {item.quantity} × {formatCurrency(Number(item.unitPrice))}</p>
                  </div>
                  <span className="font-semibold">{formatCurrency(Number(item.totalPrice))}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
              <div className="flex justify-between text-sm text-slate-600"><span>Subtotal</span><span>{formatCurrency(Number(order.subtotal))}</span></div>
              <div className="flex justify-between text-sm text-slate-600"><span>Delivery</span><span>{formatCurrency(Number(order.deliveryFee))}</span></div>
              <div className="flex justify-between text-sm text-slate-600"><span>Escrow Fee</span><span>{formatCurrency(Number(order.escrowFee))}</span></div>
              <div className="flex justify-between font-bold text-slate-900 text-base"><span>Total</span><span>{formatCurrency(Number(order.total))}</span></div>
            </div>
          </div>

          {/* Shipping */}
          {order.shipment && (
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-600" /> Shipment
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex gap-2"><MapPin className="w-4 h-4 text-slate-400 mt-0.5" /><span className="text-slate-600">{order.shipment.deliveryAddress}</span></div>
                {order.shipment.trackingNumber && (
                  <div className="flex gap-2"><Truck className="w-4 h-4 text-slate-400" /><span className="font-mono">{order.shipment.trackingNumber}</span></div>
                )}
                <StatusBadge status={order.shipment.status} />
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer */}
          <div className="card">
            <h2 className="font-semibold text-slate-900 mb-3">Customer</h2>
            <div className="space-y-1 text-sm">
              <p className="font-medium">{order.customer?.firstName} {order.customer?.lastName}</p>
              <p className="text-slate-500">{order.customer?.email}</p>
              <p className="text-slate-500">{order.customer?.phone}</p>
            </div>
          </div>

          {/* Payment */}
          <div className="card">
            <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2"><CreditCard className="w-4 h-4 text-green-600" /> Payment</h2>
            <div className="space-y-2 text-sm">
              <StatusBadge status={order.payment?.status ?? "PENDING"} />
              <p className="text-slate-500">Ref: <span className="font-mono">{order.payment?.reference ?? "—"}</span></p>
            </div>
          </div>

          {/* Escrow */}
          {order.escrow && (
            <div className="card border-green-200 bg-green-50">
              <h2 className="font-semibold text-green-900 mb-2">Escrow</h2>
              <StatusBadge status={order.escrow.status} />
              <p className="text-sm text-green-700 mt-2">{formatCurrency(Number(order.escrow.amount))} held</p>
            </div>
          )}

          {/* Dispute */}
          {order.dispute && (
            <div className="card border-red-200 bg-red-50">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <h2 className="font-semibold text-red-900">Active Dispute</h2>
              </div>
              <p className="text-sm text-red-700">{order.dispute.reason}</p>
            </div>
          )}

          {/* Action */}
          {action && (
            <div className="card">
              {order.status === "PROCESSING" && (
                <div className="mb-3">
                  <label className="label">Tracking Number</label>
                  <input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} className="input" placeholder="e.g. GH-123456" />
                </div>
              )}
              <button
                onClick={() => updateStatus(action.next)}
                disabled={updating}
                className={`btn w-full ${action.variant}`}
              >
                {updating ? <Spinner size="sm" /> : action.label}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
