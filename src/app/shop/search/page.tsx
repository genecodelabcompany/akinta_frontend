"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search, Filter, SlidersHorizontal, Package, ShoppingBag, X } from "lucide-react";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency } from "@/lib/utils/helpers";
import { toast } from "@/components/ui/toaster";

function SearchContent() {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [selectedCat, setSelectedCat] = useState(searchParams.get("categoryId") ?? "");
  const [sortBy, setSortBy] = useState("newest");
  const [addingId, setAddingId] = useState<string | null>(null);

  const search = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (selectedCat) params.set("categoryId", selectedCat);
    if (sortBy) params.set("sort", sortBy);
    const r = await fetch(`/api/products?${params}&limit=50`);
    const data = await r.json();
    setProducts(data.products ?? []);
    setLoading(false);
  };

  useEffect(() => {
    fetch("/api/categories").then((r) => r.json()).then((d) => setCategories(d.categories ?? []));
    search();
  }, []);

  useEffect(() => { search(); }, [selectedCat, sortBy]);

  const addToCart = async (productId: string) => {
    setAddingId(productId);
    try {
      const r = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, quantity: 1 }) });
      if (!r.ok) { toast("Failed to add", "error"); return; }
      toast("Added to cart!", "success");
    } catch (_e) {
      toast("Failed", "error");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Search bar */}
      <form onSubmit={(e) => { e.preventDefault(); search(); }} className="flex gap-2 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="input pl-12 text-base py-3 rounded-xl"
            placeholder="Search products..."
          />
          {query && (
            <button type="button" onClick={() => { setQuery(""); }} className="absolute right-4 top-1/2 -translate-y-1/2">
              <X className="w-4 h-4 text-slate-400" />
            </button>
          )}
        </div>
        <button type="submit" className="btn btn-primary px-6">Search</button>
      </form>

      <div className="flex gap-8">
        {/* Sidebar filters */}
        <div className="w-48 flex-shrink-0 hidden md:block">
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" /> Categories
              </h3>
              <div className="space-y-1">
                <button
                  onClick={() => setSelectedCat("")}
                  className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-colors ${!selectedCat ? "bg-green-100 text-green-700 font-medium" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  All Categories
                </button>
                {categories.map((cat: any) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCat(selectedCat === cat.id ? "" : cat.id)}
                    className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-colors ${selectedCat === cat.id ? "bg-green-100 text-green-700 font-medium" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    {cat.name}
                    <span className="text-xs text-slate-400 ml-1">({cat._count?.products ?? 0})</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-slate-900 mb-3">Sort By</h3>
              <div className="space-y-1">
                {[
                  { value: "newest", label: "Newest" },
                  { value: "price_asc", label: "Price: Low to High" },
                  { value: "price_desc", label: "Price: High to Low" },
                  { value: "popular", label: "Most Popular" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setSortBy(opt.value)}
                    className={`w-full text-left text-sm px-3 py-2 rounded-lg transition-colors ${sortBy === opt.value ? "bg-slate-900 text-white font-medium" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-4">
            <p className="text-slate-500 text-sm">{loading ? "Searching..." : `${products.length} results${query ? ` for "${query}"` : ""}`}</p>
          </div>

          {loading ? (
            <div className="flex justify-center py-16"><Spinner size="lg" /></div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 bg-slate-50 rounded-2xl">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600 font-medium mb-2">No products found</p>
              <p className="text-slate-400 text-sm">Try a different search term or category</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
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
                      <h3 className="font-semibold text-slate-900 text-sm mb-1 hover:text-green-700 transition-colors line-clamp-2">{product.name}</h3>
                    </Link>
                    {product.store && (
                      <Link href={`/shop/${product.store.slug}`} className="text-xs text-slate-400 hover:text-green-600 block mb-2">{product.store.name}</Link>
                    )}
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-green-700">{formatCurrency(Number(product.price))}</span>
                        {product.comparePrice && (
                          <span className="text-xs text-slate-400 line-through ml-1">{formatCurrency(Number(product.comparePrice))}</span>
                        )}
                      </div>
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

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <SearchContent />
    </Suspense>
  );
}
