"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, ShoppingCart, Star, ArrowRight, Zap, Shield, Truck } from "lucide-react";
import { toast } from "@/components/ui/toaster";
import { Spinner } from "@/components/ui/loading";

export default function ShopPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [featured, setFeatured] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/products?limit=12").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/products?featured=true&limit=6").then((r) => r.json()),
    ]).then(([prods, cats, feat]) => {
      setProducts(prods.products ?? []);
      setCategories(cats.categories ?? []);
      setFeatured(feat.products ?? []);
    }).finally(() => setLoading(false));
  }, []);

  const addToCart = async (productId: string) => {
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      if (res.status === 401) { toast("Please sign in to add items to cart", "info"); return; }
      if (!res.ok) { toast("Failed to add to cart", "error"); return; }
      toast("Added to cart!", "success");
    } catch (_e) { toast("Failed to add to cart", "error"); }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) window.location.href = `/shop/search?q=${encodeURIComponent(search)}`;
  };

  return (
    <div>
      {/* Hero banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white">
        <div className="max-w-7xl mx-auto px-4 py-10 md:py-16">
          <div className="max-w-2xl">
            <h1 className="text-3xl md:text-4xl font-bold mb-3">Shop Africa&apos;s Best</h1>
            <p className="text-slate-300 mb-6">Millions of products from verified sellers across Africa</p>
            <form onSubmit={handleSearch} className="flex gap-2 max-w-lg">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  placeholder="Search products, brands, categories..."
                />
              </div>
              <button type="submit" className="btn-primary btn px-5 rounded-xl">Search</button>
            </form>
          </div>
        </div>
      </div>

      {/* Trust badges */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-center gap-8 overflow-x-auto">
            {[
              { icon: Shield, label: "Escrow Protected" },
              { icon: Truck, label: "Fast Delivery" },
              { icon: Zap, label: "AI-Powered" },
            ].map((t) => (
              <div key={t.label} className="flex items-center gap-2 text-sm text-slate-600 whitespace-nowrap">
                <t.icon className="w-4 h-4 text-green-600" />
                {t.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 space-y-10">
        {loading ? (
          <div className="flex items-center justify-center h-48"><Spinner size="lg" /></div>
        ) : (
          <>
            {/* Categories */}
            {categories.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-slate-900">Browse Categories</h2>
                  <Link href="/shop/search" className="text-sm text-green-600 hover:underline flex items-center gap-1">
                    All categories <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {categories.slice(0, 12).map((cat: any) => (
                    <Link
                      key={cat.id}
                      href={`/shop/search?categoryId=${cat.id}`}
                      className="bg-white rounded-xl border border-slate-200 p-4 text-center hover:border-green-300 hover:shadow-sm transition-all"
                    >
                      {cat.imageUrl ? (
                        <Image src={cat.imageUrl} alt={cat.name} width={48} height={48} className="mx-auto mb-2 rounded-lg" />
                      ) : (
                        <div className="w-12 h-12 bg-green-100 rounded-lg mx-auto mb-2 flex items-center justify-center">
                          <span className="text-green-600 text-lg">🛍️</span>
                        </div>
                      )}
                      <p className="text-xs font-medium text-slate-700 truncate">{cat.name}</p>
                      <p className="text-xs text-slate-400">{cat._count?.products ?? 0}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Featured products */}
            {featured.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-slate-900">⚡ Featured</h2>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {featured.map((product: any) => (
                    <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
                  ))}
                </div>
              </section>
            )}

            {/* All products */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-slate-900">All Products</h2>
                <Link href="/shop/search" className="text-sm text-green-600 hover:underline flex items-center gap-1">
                  Browse all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {products.length === 0 ? (
                <div className="empty-state card">
                  <p className="text-slate-400">No products available yet. Check back soon!</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {products.map((product: any) => (
                    <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function ProductCard({ product, onAddToCart }: { product: any; onAddToCart: (id: string) => void }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-md transition-shadow group">
      <Link href={`/shop/product/${product.id}`}>
        <div className="aspect-square bg-slate-100 overflow-hidden">
          {product.images?.[0] ? (
            <Image src={product.images[0]} alt={product.name} width={250} height={250} className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300 text-4xl">🛍️</div>
          )}
        </div>
      </Link>
      <div className="p-3">
        <Link href={`/shop/product/${product.id}`}>
          <p className="text-sm font-medium text-slate-900 truncate hover:text-green-600">{product.name}</p>
        </Link>
        <p className="text-xs text-slate-400 mb-2">{product.store?.name}</p>
        {product.rating > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <Star className="w-3 h-3 text-yellow-400 fill-current" />
            <span className="text-xs text-slate-500">{Number(product.rating).toFixed(1)} ({product.reviewCount})</span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <div>
            <span className="font-bold text-slate-900">GHS {Number(product.price).toFixed(2)}</span>
            {product.comparePrice && (
              <span className="text-xs text-slate-400 line-through ml-1">GHS {Number(product.comparePrice).toFixed(2)}</span>
            )}
          </div>
          <button
            onClick={() => onAddToCart(product.id)}
            className="p-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
