"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck, MapPin, Package, ChevronRight } from "lucide-react";
import { toast } from "@/components/ui/toaster";
import { formatCurrency } from "@/lib/utils/helpers";
import { Spinner } from "@/components/ui/loading";

export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isProtected, setIsProtected] = useState(true);
  const [address, setAddress] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    addressLine1: "",
    city: "",
    region: "Greater Accra",
  });

  useEffect(() => {
    fetch("/api/cart")
      .then((r) => r.json())
      .then((d) => { setCart(d); setLoading(false); });
  }, []);

  const DELIVERY_FEE = 15;
  const subtotal = cart?.subtotal ?? 0;
  const escrowFee = isProtected ? Math.max(subtotal * 0.01, 5) : 0;
  const total = subtotal + DELIVERY_FEE + escrowFee;

  async function handleCheckout() {
    if (!address.firstName || !address.addressLine1 || !address.city) {
      toast("Please complete your delivery address", "warning");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, isProtected, deliveryFee: DELIVERY_FEE }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Checkout failed", "error");
        setSubmitting(false);
        return;
      }
      window.location.href = data.authorizationUrl;
    } catch (_e) {
      toast("Checkout failed. Please try again.", "error");
      setSubmitting(false);
    }
  }

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Spinner size="lg" /></div>;

  if (!cart?.cart?.items?.length) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8">
        <Package className="w-16 h-16 text-slate-200 mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Your cart is empty</h2>
        <p className="text-slate-500 mb-6">Add some products before checking out.</p>
        <button onClick={() => router.push("/shop")} className="btn btn-primary">Browse Products</button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Checkout</h1>

      <div className="grid lg:grid-cols-5 gap-8">
        <div className="lg:col-span-3 space-y-6">
          {/* Delivery Address */}
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="w-5 h-5 text-green-600" />
              <h2 className="font-semibold text-slate-900">Delivery Address</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">First Name</label>
                <input value={address.firstName} onChange={(e) => setAddress({ ...address, firstName: e.target.value })} className="input" placeholder="Ama" />
              </div>
              <div>
                <label className="label">Last Name</label>
                <input value={address.lastName} onChange={(e) => setAddress({ ...address, lastName: e.target.value })} className="input" placeholder="Osei" />
              </div>
              <div>
                <label className="label">Phone</label>
                <input value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} className="input" placeholder="+233 24 000 0000" type="tel" />
              </div>
              <div>
                <label className="label">City</label>
                <input value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} className="input" placeholder="Accra" />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Street Address</label>
                <input value={address.addressLine1} onChange={(e) => setAddress({ ...address, addressLine1: e.target.value })} className="input" placeholder="123 Main Street, Osu" />
              </div>
              <div>
                <label className="label">Region</label>
                <select value={address.region} onChange={(e) => setAddress({ ...address, region: e.target.value })} className="input">
                  {["Greater Accra", "Ashanti", "Western", "Eastern", "Volta", "Northern", "Upper East", "Upper West", "Central", "Bono"].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Escrow protection */}
          <div className="card">
            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={isProtected} onChange={(e) => setIsProtected(e.target.checked)} className="mt-1" />
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-green-600" />
                  <span className="font-medium text-slate-900">KINTA Buyer Protection</span>
                  <span className="badge badge-green text-xs">Recommended</span>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  Your payment is held in escrow and only released to the seller after you confirm delivery.
                  Fee: 1% of order value (min GHS 5). Covers disputes, refunds, and buyer protection.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-2">
          <div className="card sticky top-4">
            <h2 className="font-semibold text-slate-900 mb-4">Order Summary</h2>

            <div className="space-y-3 mb-4">
              {(cart?.cart?.items ?? []).map((item: any) => (
                <div key={item.id} className="flex items-center gap-3">
                  {item.product.images?.[0] && (
                    <img src={item.product.images[0]} alt={item.product.name} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.product.name}</p>
                    <p className="text-xs text-slate-400">Qty: {item.quantity}</p>
                  </div>
                  <span className="text-sm font-semibold text-slate-900">
                    {formatCurrency(Number(item.product.price) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery fee</span>
                <span>{formatCurrency(DELIVERY_FEE)}</span>
              </div>
              {isProtected && (
                <div className="flex justify-between text-green-700">
                  <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> Buyer protection</span>
                  <span>{formatCurrency(escrowFee)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg pt-2 border-t border-slate-100">
                <span>Total</span>
                <span className="text-green-700">{formatCurrency(total)}</span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={submitting}
              className="btn btn-primary w-full btn-lg mt-5"
            >
              {submitting ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Redirecting to Paystack...</>
              ) : (
                <>Pay with Paystack <ChevronRight className="w-4 h-4" /></>
              )}
            </button>

            <p className="text-xs text-slate-400 text-center mt-3">
              Secured by Paystack · 256-bit SSL encryption
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
