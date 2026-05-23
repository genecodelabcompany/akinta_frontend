"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Search, Filter, Edit, Trash2, Eye, Package } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatDate } from "@/lib/utils/helpers";

export default function SellerProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [total, setTotal] = useState(0);

  const loadProducts = async (q?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data.products ?? []);
      setTotal(data.total ?? 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProducts(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Archive this product?")) return;
    try {
      await fetch(`/api/products/${id}`, { method: "DELETE" });
      toast("Product archived", "success");
      loadProducts();
    } catch (_e) {
      toast("Failed to archive product", "error");
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadProducts(searchTerm);
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="text-slate-500 text-sm">{total} total products</p>
        </div>
        <Link href="/seller/products/new" className="btn-primary btn">
          <Plus className="w-4 h-4" /> Add Product
        </Link>
      </div>

      {/* Search */}
      <div className="card-sm">
        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
              placeholder="Search products..."
            />
          </div>
          <button type="submit" className="btn-outline btn">Search</button>
        </form>
      </div>

      {/* Products grid */}
      {loading ? (
        <div className="flex items-center justify-center h-48"><Spinner size="lg" /></div>
      ) : products.length === 0 ? (
        <div className="card empty-state">
          <Package className="w-12 h-12 text-slate-300 mb-4" />
          <h3 className="font-semibold text-slate-700 mb-2">No products yet</h3>
          <p className="text-slate-400 text-sm mb-6">Add your first product to start selling</p>
          <Link href="/seller/products/new" className="btn-primary btn">
            <Plus className="w-4 h-4" /> Add Product
          </Link>
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Category</th>
                <th>Status</th>
                <th>Added</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
                        {product.images?.[0] ? (
                          <Image src={product.images[0]} alt={product.name} width={40} height={40} className="object-cover w-full h-full" />
                        ) : (
                          <Package className="w-5 h-5 text-slate-400 m-2.5" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-slate-900 text-sm truncate max-w-[180px]">{product.name}</p>
                        <p className="text-xs text-slate-400">{product.sku ?? "No SKU"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="font-medium">GHS {Number(product.price).toFixed(2)}</td>
                  <td>
                    <span className={`font-medium text-sm ${product.stockQuantity <= product.lowStockAlert ? "text-red-600" : "text-slate-700"}`}>
                      {product.stockQuantity}
                    </span>
                  </td>
                  <td className="text-slate-500 text-sm">{product.category?.name ?? "—"}</td>
                  <td>
                    <StatusBadge status={product.isActive ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td className="text-slate-500 text-sm">{formatDate(product.createdAt)}</td>
                  <td>
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/shop/product/${product.id}`} className="p-1.5 hover:bg-slate-100 rounded-lg" title="View">
                        <Eye className="w-4 h-4 text-slate-500" />
                      </Link>
                      <Link href={`/seller/products/${product.id}`} className="p-1.5 hover:bg-slate-100 rounded-lg" title="Edit">
                        <Edit className="w-4 h-4 text-slate-500" />
                      </Link>
                      <button onClick={() => handleDelete(product.id)} className="p-1.5 hover:bg-red-50 rounded-lg" title="Archive">
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
