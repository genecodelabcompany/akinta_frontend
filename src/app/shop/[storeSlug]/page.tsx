"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { MapPin, Star, ShoppingBag, Package, MessageSquare } from "lucide-react";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency } from "@/lib/utils/helpers";
import { toast } from "@/components/ui/toaster";

export default function StorePage() {
  const params = useParams();
  const [store, setStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`/api/stores/${params.storeSlug}`).then((r) => r.json()),
      fetch(`/api/products?storeSlug=${params.storeSlug}&limit=50`).then((r) => r.json()),
    ]).then(([storeData, productsData]) => {
      setStore(storeData.store);
      setProducts(productsData.products ?? []);
      setLoading(false);
    });
  }, [params.storeSlug]);

  const addToCart = async (productId: string) => {
    setAddingId(productId);
    try {
      const r = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      if (!r.ok) { toast("Failed to add", "error"); return; }
      toast("Added to cart!", "success");
    } catch (_e) {
      toast("Failed", "error");
    } finally {
      setAddingId(null);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;
  if (!store) return (
    <div className="max-w-3xl mx-auto px-4 py-16 text-center">
      <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
      <p className="text-slate-500">Store not found</p>
      <Link href="/shop" className="btn btn-primary mt-4">Back to Shop</Link>
    </div>
  );

  return (
    <div>
      {/* Banner */}
      <div className="relative h-40 bg-gradient-to-r from-slate-900 to-green-900 overflow-hidden">
        {store.bannerUrl && <img src={store.bannerUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-50" />}
      </div>

      {/* Store header */}
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-end gap-4 -mt-8 mb-6">
          <div className="w-20 h-20 rounded-2xl border-4 border-white bg-white shadow-lg overflow-hidden flex-shrink-0">
            {store.logoUrl ? (
              <img src={store.logoUrl} alt={store.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-green-100 flex items-center justify-center">
                <span className="text-2xl font-bold text-green-700">{store.name[0]}</span>
              </div>
            )}
          </div>
          <div className="pb-2">
            <h1 className="text-2xl font-bold text-slate-900">{store.name}</h1>
            <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
              {store.seller?.rating > 0 && (
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  <span>{Number(store.seller.rating).toFixed(1)}</span>
                </div>
              )}
              <span>{products.length} products</span>
              {store.seller?.totalOrders > 0 && <span>{store.seller.totalOrders} orders fulfilled</span>}
            </div>
          </div>
          {store.whatsappNumber && store.whatsappEnabled && (
            <a
              href={`https://wa.me/${store.whatsappNumber.replace(/\D/g, "")}?text=Hi, I want to shop at ${store.name}`}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto btn btn-outline flex items-center gap-2 text-green-700 border-green-300"
            >
              <MessageSquare className="w-4 h-4" /> WhatsApp
            </a>
          )}
        </div>

        {store.description && (
          <p className="text-slate-600 text-sm mb-8 max-w-2xl">{store.description}</p>
        )}

        {/* Products */}
        <div className="pb-12">
          <h2 className="text-lg font-bold text-slate-900 mb-4">All Products ({products.length})</h2>
          {products.length === 0 ? (
            <div className="text-center py-16 bg-slate-50 rounded-2xl">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">No products available</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((product: any) => (
                <div key={product.id} className="card p-0 overflow-hidden group hover:shadow-md transition-all">
                  <Link href={`/shop/product/${product.id}`}>
                    <div className="aspect-square overflow-hidden bg-slate-100">
                      <img
                        src={product.images?.[0] ?? `https://via.placeholder.com/300?text=${encodeURIComponent(product.name)}`}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  </Link>
                  <div className="p-3">
                    <Link href={`/shop/product/${product.id}`}>
                      <h3 className="font-semibold text-slate-900 text-sm mb-1 hover:text-green-700 transition-colors truncate">{product.name}</h3>
                    </Link>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-green-700">{formatCurrency(Number(product.price))}</span>
                      <button
                        onClick={() => addToCart(product.id)}
                        disabled={addingId === product.id || product.stockQuantity === 0}
                        className="p-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
