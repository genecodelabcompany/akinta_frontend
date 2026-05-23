"use client";

import { useState, useRef } from "react";
import { Search, Upload, Loader2, ExternalLink, Package, Star, Truck } from "lucide-react";
import { toast } from "@/components/ui/toaster";

export default function SellerSourcingPage() {
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleSearch() {
    if (!description && !imageUrl) {
      toast("Enter a description or upload an image", "warning");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/sourcing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, imageUrl: imageUrl || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Sourcing failed", "error");
        return;
      }
      setResults(data);
      toast("Found matching suppliers!", "success");
    } catch (err) {
      toast("Sourcing search failed", "error");
    }
    setLoading(false);
  }

  async function handleImageUpload(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", "kinta_products");
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "kinta-platform";
      const uploadUrl = "https://api.cloudinary.com/v1_1/" + cloudName + "/image/upload";
      const res = await fetch(uploadUrl, { method: "POST", body: formData });
      const data = await res.json();
      if (data.secure_url) {
        setImageUrl(data.secure_url);
        toast("Image uploaded!", "success");
      }
    } catch (err) {
      toast("Failed to upload image", "error");
    }
    setUploading(false);
  }

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Product Sourcing</h1>
          <p className="text-slate-500 text-sm">Find suppliers by image or description</p>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4">Find Suppliers</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Describe what you want to source</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input resize-none"
              rows={3}
              placeholder="e.g. Women's running shoes size 36-42, white/black colorway"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 border-t border-slate-200" />
            <span className="text-sm text-slate-400">or upload an image</span>
            <div className="flex-1 border-t border-slate-200" />
          </div>

          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageUpload(file);
              }}
            />
            {imageUrl ? (
              <div className="relative w-32 h-32 rounded-xl overflow-hidden border border-slate-200">
                <img src={imageUrl} alt="Product" className="w-full h-full object-cover" />
                <button
                  onClick={() => setImageUrl("")}
                  className="absolute top-1 right-1 bg-white/80 rounded-full p-1 text-slate-600 hover:bg-white"
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="btn btn-outline w-full py-8 flex-col gap-2 border-dashed"
              >
                {uploading ? (
                  <Loader2 className="w-6 h-6 animate-spin text-green-500" />
                ) : (
                  <Upload className="w-6 h-6 text-slate-400" />
                )}
                <span className="text-slate-500 text-sm">
                  {uploading ? "Uploading..." : "Click to upload product image"}
                </span>
              </button>
            )}
          </div>

          <button
            onClick={handleSearch}
            disabled={loading || (!description && !imageUrl)}
            className="btn btn-primary w-full btn-lg"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Analyzing...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" /> Find Suppliers
              </>
            )}
          </button>
        </div>
      </div>

      {results && (
        <div className="space-y-4">
          <div className="card bg-blue-50 border-blue-200">
            <h3 className="font-semibold text-blue-900 mb-3">AI Analysis</h3>
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="badge badge-blue">Category: {results.analysis?.category}</span>
              {results.keywords?.map((k: string) => (
                <span key={k} className="badge badge-gray">{k}</span>
              ))}
            </div>
          </div>

          <h3 className="font-semibold text-slate-900">Matching Suppliers ({results.suppliers?.length})</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {results.suppliers?.map((supplier: any, i: number) => (
              <div key={i} className="card hover:shadow-md transition-shadow">
                <div className="flex gap-4">
                  {supplier.imageUrl && (
                    <img src={supplier.imageUrl} alt={supplier.productName} className="w-20 h-20 rounded-xl object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-slate-900 text-sm">{supplier.productName}</h4>
                      <span className="badge badge-green text-xs">{Math.round(supplier.confidence * 100)}% match</span>
                    </div>
                    <p className="text-xs text-slate-500 mb-2">{supplier.supplierName} · {supplier.platform}</p>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="font-bold text-green-700">GHS {supplier.price?.toFixed(2)}</span>
                      <span className="text-slate-400 text-xs">MOQ: {supplier.moq}</span>
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Star className="w-3 h-3 text-yellow-400" /> {supplier.rating}</span>
                      <span className="flex items-center gap-1"><Truck className="w-3 h-3" /> {supplier.shippingTime}</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  <button className="btn btn-primary btn-sm flex-1">Request Quote</button>
                  {supplier.url && (
                    <a href={supplier.url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="card text-center py-8 border-dashed border-2">
            <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 text-sm mb-2">Can&apos;t find what you&apos;re looking for?</p>
            <button className="btn btn-outline btn-sm">Request Manual Sourcing Review</button>
          </div>
        </div>
      )}
    </div>
  );
}
