"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle, XCircle, Loader2, ShoppingBag, ArrowRight } from "lucide-react";

function PaymentContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "failed">("loading");
  const [order, setOrder] = useState<any>(null);

  useEffect(() => {
    const reference = searchParams.get("reference") || searchParams.get("trxref");
    if (!reference) { setStatus("failed"); return; }

    fetch(`/api/payments/verify?reference=${reference}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setStatus("success");
          setOrder(data.order);
        } else {
          setStatus("failed");
        }
      })
      .catch(() => setStatus("failed"));
  }, [searchParams]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-green-600 animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-900">Verifying payment...</h2>
          <p className="text-slate-500 mt-2">Please wait, do not close this page</p>
        </div>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Payment Successful!</h1>
          <p className="text-slate-500 mb-6">Your order has been placed and is protected by KINTA escrow.</p>

          {order && (
            <div className="bg-slate-50 rounded-xl p-4 mb-6 text-left">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-500">Order Number</span>
                <span className="font-mono font-bold text-green-700">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-500">Total Paid</span>
                <span className="font-bold">GHS {Number(order.total).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Items</span>
                <span>{order.items?.length} item(s)</span>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {order && (
              <Link href={`/shop/orders/${order.id}`} className="btn btn-primary w-full">
                Track Your Order <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <Link href="/shop" className="btn btn-outline w-full">
              <ShoppingBag className="w-4 h-4" /> Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <XCircle className="w-8 h-8 text-red-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Payment Failed</h1>
        <p className="text-slate-500 mb-6">Something went wrong with your payment. Your cart is still saved.</p>
        <div className="space-y-3">
          <Link href="/shop/cart" className="btn btn-primary w-full">Try Again</Link>
          <Link href="/shop" className="btn btn-outline w-full">Back to Shop</Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={null}>
      <PaymentContent />
    </Suspense>
  );
}
