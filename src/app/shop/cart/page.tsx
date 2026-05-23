"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Shield } from "lucide-react";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";

export default function CartPage() {
  const [cart, setCart] = useState<any>(null);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [isProtected, setIsProtected] = useState(false);

  const loadCart = async () => {
    try {
      const res = await fetch("/api/cart");
      if (res.status === 401) { setLoading(false); return; }
      const data = await res.json();
      setCart(data.cart);
      setSubtotal(data.subtotal ?? 0);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadCart(); }, []);

  const updateQty = async (itemId: string, quantity: number) => {
    if (quantity < 1) { removeItem(itemId); return; }
    await fetch(`/api/cart/${itemId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quantity }) });
    loadCart();
  };

  const removeItem = async (itemId: string) => {
    await fetch(`/api/cart/${itemId}`, { method: "DELETE" });
    loadCart();
    toast("Item removed", "info");
  };

  const checkout = async () => {
    if (!cart?.items?.length) return;
    setCheckingOut(true);
    try {
      // Group by store (simplified — create one order per store)
      const storeId = cart.items[0].product.store.id;
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId,
          items: cart.items.map((i: any) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
          isProtected,
        }),
      });
      const orderData = await res.json();
      if (!res.ok) { toast(orderData.error ?? "Failed to create order", "error"); return; }

      const payRes = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: orderData.order.id }),
      });
      const payData = await payRes.json();
      if (!payRes.ok) { toast(payData.error ?? "Payment initialization failed", "error"); return; }

      window.location.href = payData.authorizationUrl;
    } catch (_e) {
      toast("Checkout failed. Please try again.", "error");
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  const deliveryFee = 10;
  const escrowFee = isProtected ? Math.max(subtotal * 0.01, 5) : 0;
  const total = subtotal + deliveryFee + escrowFee;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-8">Your Cart</h1>

      {!cart?.items?.length ? (
        <div className="card empty-state">
          <ShoppingBag className="w-16 h-16 text-slate-300 mb-4" />
          <h2 className="text-xl font-semibold text-slate-700 mb-2">Your cart is empty</h2>
          <p className="text-slate-400 mb-6">Discover products from African sellers</p>
          <Link href="/shop" className="btn-primary btn">Start Shopping</Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Items */}
          <div className="lg:col-span-2 space-y-4">
            {cart.items.map((item: any) => (
              <div key={item.id} className="card-sm flex gap-4">
                <div className="w-20 h-20 bg-slate-100 rounded-xl overflow-hidden flex-shrink-0">
                  {item.product.images?.[0] ? (
                    <Image src={item.product.images[0]} alt={item.product.name} width={80} height={80} className="object-cover w-full h-full" />
                  ) : <div className="w-full h-full flex items-center justify-center text-2xl">🛍️</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <Link href={`/shop/product/${item.productId}`}>
                    <p className="font-medium text-slate-900 hover:text-green-600 truncate">{item.product.name}</p>
                  </Link>
                  <p className="text-xs text-slate-400 mb-3">{item.product.store?.name}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 bg-slate-100 rounded-lg px-2 py-1">
                      <button onClick={() => updateQty(item.id, item.quantity - 1)} className="p-0.5 hover:text-green-600">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
                      <button onClick={() => updateQty(item.id, item.quantity + 1)} className="p-0.5 hover:text-green-600">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-slate-900">GHS {(Number(item.product.price) * item.quantity).toFixed(2)}</span>
                      <button onClick={() => removeItem(item.id)} className="text-red-400 hover:text-red-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="space-y-4">
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-4">Order Summary</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>GHS {subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Delivery</span><span>GHS {deliveryFee.toFixed(2)}</span></div>
                {escrowFee > 0 && <div className="flex justify-between"><span className="text-slate-500">Protection fee</span><span>GHS {escrowFee.toFixed(2)}</span></div>}
                <div className="border-t border-slate-200 pt-3 flex justify-between font-bold text-base">
                  <span>Total</span><span>GHS {total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="card bg-green-50 border-green-200">
              <div className="flex items-start gap-3">
                <input type="checkbox" id="protect" checked={isProtected} onChange={(e) => setIsProtected(e.target.checked)} className="mt-0.5 w-4 h-4 accent-green-600" />
                <div>
                  <label htmlFor="protect" className="text-sm font-medium text-green-800 flex items-center gap-1 cursor-pointer">
                    <Shield className="w-4 h-4" /> Protected Checkout +GHS {Math.max(subtotal * 0.01, 5).toFixed(2)}
                  </label>
                  <p className="text-xs text-green-600 mt-1">Priority dispute handling & guaranteed refund protection</p>
                </div>
              </div>
            </div>

            <button onClick={checkout} disabled={checkingOut} className="btn-primary btn w-full btn-lg">
              {checkingOut ? "Processing..." : <>Pay with Paystack <ArrowRight className="w-4 h-4" /></>}
            </button>
            <p className="text-xs text-slate-400 text-center">Funds held in escrow until delivery confirmed</p>
          </div>
        </div>
      )}
    </div>
  );
}
