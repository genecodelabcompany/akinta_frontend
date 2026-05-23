"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShoppingCart, Star, Shield, Truck, Package, MessageSquare, Plus, Minus } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatCurrency } from "@/lib/utils/helpers";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    fetch(`/api/products/${params.id}`)
      .then((r) => r.json())
      .then((d) => { setProduct(d.product); setLoading(false); });
  }, [params.id]);

  const addToCart = async () => {
    setAdding(true);
    try {
      const r = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity: qty }),
      });
      const data = await r.json();
      if (!r.ok) { toast(data.error ?? "Failed to add", "error"); return; }
      toast("Added to cart!", "success");
    } catch (_e) {
      toast("Failed to add to cart", "error");
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;
  if (!product) return (
    <div className="text-center py-16">
      <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
      <p className="text-slate-500">Product not found</p>
      <Link href="/shop" className="btn btn-primary mt-4">Back to Shop</Link>
    </div>
  );

  const images = product.images?.length > 0 ? product.images : [`https://via.placeholder.com/400x400?text=${encodeURIComponent(product.name)}`];
  const discount = product.comparePrice ? Math.round((1 - product.price / product.comparePrice) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <Link href="/shop" className="btn btn-sm btn-outline inline-flex"><ArrowLeft className="w-4 h-4" /> Back to Shop</Link>

      <div className="grid lg:grid-cols-2 gap-10">
        {/* Images */}
        <div className="space-y-3">
          <div className="aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
            <img src={images[activeImg]} alt={product.name} className="w-full h-full object-cover" />
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((img: string, i: number) => (
                <button key={i} onClick={() => setActiveImg(i)} className={`w-16 h-16 rounded-xl overflow-hidden border-2 flex-shrink-0 ${i === activeImg ? "border-green-500" : "border-transparent"}`}>
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-5">
          {product.category && (
            <Link href={`/shop?categoryId=${product.categoryId}`} className="text-xs font-semibold text-green-600 uppercase tracking-wider hover:underline">
              {product.category.name}
            </Link>
          )}
          <h1 className="text-3xl font-bold text-slate-900">{product.name}</h1>

          {/* Rating */}
          {product.reviewCount > 0 && (
            <div className="flex items-center gap-2">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className={`w-4 h-4 ${s <= Math.round(product.rating ?? 0) ? "text-yellow-400 fill-yellow-400" : "text-slate-200"}`} />
                ))}
              </div>
              <span className="text-sm text-slate-500">({product.reviewCount} reviews)</span>
            </div>
          )}

          {/* Price */}
          <div className="flex items-end gap-3">
            <span className="text-4xl font-black text-slate-900">{formatCurrency(Number(product.price))}</span>
            {product.comparePrice && (
              <span className="text-xl text-slate-400 line-through">{formatCurrency(Number(product.comparePrice))}</span>
            )}
            {discount > 0 && (
              <span className="px-2 py-1 bg-red-100 text-red-700 text-sm font-bold rounded-lg">{discount}% OFF</span>
            )}
          </div>

          {/* Stock */}
          <div className="flex items-center gap-2">
            {product.stockQuantity > 0 ? (
              <span className="text-sm text-green-600 font-medium">{product.stockQuantity} in stock</span>
            ) : (
              <span className="text-sm text-red-600 font-medium">Out of stock</span>
            )}
          </div>

          {/* Quantity */}
          {product.stockQuantity > 0 && (
            <div className="space-y-3">
              <label className="label">Quantity</label>
              <div className="flex items-center gap-3">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center hover:border-green-400 transition-colors">
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center font-bold text-lg">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(product.stockQuantity, q + 1))} className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center hover:border-green-400 transition-colors">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <button
            onClick={addToCart}
            disabled={adding || product.stockQuantity === 0}
            className="btn btn-primary w-full btn-lg"
          >
            {adding ? <Spinner size="sm" /> : <><ShoppingCart className="w-5 h-5" /> Add to Cart</>}
          </button>

          {/* Trust badges */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { icon: Shield, text: "Escrow Protected" },
              { icon: Truck, text: "Fast Delivery" },
              { icon: MessageSquare, text: "WhatsApp Support" },
            ].map((badge) => (
              <div key={badge.text} className="text-center p-3 bg-slate-50 rounded-xl">
                <badge.icon className="w-5 h-5 text-green-600 mx-auto mb-1" />
                <p className="text-xs text-slate-600">{badge.text}</p>
              </div>
            ))}
          </div>

          {/* Store info */}
          {product.store && (
            <Link href={`/shop/${product.store.slug}`} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
              {product.store.logoUrl ? (
                <img src={product.store.logoUrl} alt={product.store.name} className="w-10 h-10 rounded-full object-cover" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                  <span className="text-green-700 font-bold text-sm">{product.store.name[0]}</span>
                </div>
              )}
              <div>
                <p className="font-semibold text-slate-900 text-sm">{product.store.name}</p>
                <p className="text-xs text-slate-500">View store →</p>
              </div>
            </Link>
          )}
        </div>
      </div>

      {/* Description */}
      {product.description && (
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-3">Product Description</h2>
          <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{product.description}</p>
        </div>
      )}

      {/* Tags */}
      {product.tags?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {product.tags.map((tag: string) => (
            <Link key={tag} href={`/shop?q=${tag}`} className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-sm hover:bg-green-100 hover:text-green-700 transition-colors">
              #{tag}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
