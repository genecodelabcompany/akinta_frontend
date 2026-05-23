"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Package, Truck, MapPin, Shield, Phone, AlertCircle, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toaster";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";

const ORDER_STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

export default function CustomerOrderDetailPage() {
  const params = useParams();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeDesc, setDisputeDesc] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/orders/${params.id}`)
      .then((r) => r.json())
      .then((d) => { setOrder(d.order); setLoading(false); });
  }, [params.id]);

  const submitDispute = async () => {
    if (!disputeReason.trim()) { toast("Provide a reason", "warning"); return; }
    setSubmitting(true);
    try {
      const r = await fetch("/api/disputes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, reason: disputeReason, description: disputeDesc }),
      });
      if (!r.ok) { toast("Failed to submit dispute", "error"); return; }
      toast("Dispute submitted. We'll review it shortly.", "success");
      setDisputeOpen(false);
    } catch (_e) {
      toast("Failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;
  if (!order) return (
    <div className="text-center py-16">
      <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
      <p className="text-slate-500">Order not found</p>
      <Link href="/shop/orders" className="btn btn-primary mt-4">Back to Orders</Link>
    </div>
  );

  const currentStep = ORDER_STEPS.indexOf(order.status);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/shop/orders" className="btn btn-sm btn-outline"><ArrowLeft className="w-4 h-4" /></Link>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Order {order.orderNumber}</h1>
          <p className="text-slate-500 text-sm">{formatDate(order.createdAt, "long")}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {/* Progress tracker */}
      {!["CANCELLED", "REFUNDED"].includes(order.status) && (
        <div className="card">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-4 left-0 right-0 h-0.5 bg-slate-200">
              <div className="h-full bg-green-500 transition-all duration-700" style={{ width: `${(currentStep / (ORDER_STEPS.length - 1)) * 100}%` }} />
            </div>
            {ORDER_STEPS.map((step, i) => (
              <div key={step} className="relative flex flex-col items-center gap-2">
                <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center z-10 ${i <= currentStep ? "bg-green-500 border-green-500" : "bg-white border-slate-200"}`}>
                  {i < currentStep ? (
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                  ) : i === currentStep ? (
                    <div className="w-2.5 h-2.5 rounded-full bg-white" />
                  ) : null}
                </div>
                <span className={`text-xs font-medium ${i <= currentStep ? "text-green-700" : "text-slate-400"}`}>
                  {step.charAt(0) + step.slice(1).toLowerCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Items */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4">Order Items</h2>
        <div className="space-y-3">
          {order.items?.map((item: any) => (
            <div key={item.id} className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden border border-slate-200 flex-shrink-0">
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
              <span className="font-semibold text-slate-900">{formatCurrency(Number(item.totalPrice))}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
          <div className="flex justify-between text-sm text-slate-600"><span>Subtotal</span><span>{formatCurrency(Number(order.subtotal))}</span></div>
          <div className="flex justify-between text-sm text-slate-600"><span>Delivery</span><span>{formatCurrency(Number(order.deliveryFee))}</span></div>
          <div className="flex justify-between text-sm text-slate-600"><span>Escrow Fee</span><span>{formatCurrency(Number(order.escrowFee))}</span></div>
          <div className="flex justify-between font-bold text-base text-slate-900 pt-2 border-t"><span>Total</span><span>{formatCurrency(Number(order.total))}</span></div>
        </div>
      </div>

      {/* Delivery */}
      {order.shipment && (
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2"><Truck className="w-4 h-4 text-blue-600" /> Delivery Info</h2>
          <div className="space-y-2 text-sm">
            <div className="flex gap-2"><MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" /><span className="text-slate-600">{order.shipment.deliveryAddress}</span></div>
            {order.shipment.trackingNumber && (
              <div className="flex gap-2">
                <Truck className="w-4 h-4 text-slate-400" />
                <span>Tracking: <span className="font-mono font-bold">{order.shipment.trackingNumber}</span></span>
              </div>
            )}
            <StatusBadge status={order.shipment.status} />
          </div>
        </div>
      )}

      {/* Escrow */}
      {order.escrow && (
        <div className={`card ${order.escrow.status === "HELD" ? "border-yellow-200 bg-yellow-50" : "border-green-200 bg-green-50"}`}>
          <div className="flex items-center gap-2 mb-1">
            <Shield className={`w-4 h-4 ${order.escrow.status === "HELD" ? "text-yellow-600" : "text-green-600"}`} />
            <h2 className="font-semibold text-slate-900">Escrow Protection</h2>
          </div>
          <p className="text-sm text-slate-600">
            {order.escrow.status === "HELD"
              ? `GHS ${Number(order.escrow.amount).toFixed(2)} is held securely until you confirm delivery.`
              : `Payment has been ${order.escrow.status.toLowerCase()} to the seller.`}
          </p>
          <StatusBadge status={order.escrow.status} />
        </div>
      )}

      {/* Actions */}
      {["SHIPPED", "DELIVERED"].includes(order.status) && !order.dispute && (
        <div className="flex gap-3">
          {order.status === "SHIPPED" && (
            <button className="btn btn-primary flex-1" onClick={() => toast("Delivery confirmation coming soon", "info")}>
              Confirm Delivery
            </button>
          )}
          <button onClick={() => setDisputeOpen(true)} className="btn btn-outline text-red-600 border-red-200 hover:border-red-400">
            <AlertCircle className="w-4 h-4" /> Open Dispute
          </button>
        </div>
      )}

      {order.dispute && (
        <div className="card border-red-200 bg-red-50">
          <div className="flex gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
            <div>
              <p className="font-semibold text-red-900 text-sm">Dispute Opened</p>
              <p className="text-sm text-red-700">{order.dispute.reason}</p>
              <StatusBadge status={order.dispute.status} />
            </div>
          </div>
        </div>
      )}

      {/* Dispute modal */}
      <Modal open={disputeOpen} onClose={() => setDisputeOpen(false)} title="Open a Dispute">
        <div className="space-y-4">
          <div>
            <label className="label">Reason *</label>
            <select value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} className="input">
              <option value="">Select a reason...</option>
              <option value="Item not received">Item not received</option>
              <option value="Item not as described">Item not as described</option>
              <option value="Item damaged">Item arrived damaged</option>
              <option value="Wrong item">Wrong item received</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea value={disputeDesc} onChange={(e) => setDisputeDesc(e.target.value)} rows={4} className="input resize-none" placeholder="Describe the issue in detail..." />
          </div>
          <button onClick={submitDispute} disabled={submitting} className="btn btn-danger w-full">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit Dispute"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
