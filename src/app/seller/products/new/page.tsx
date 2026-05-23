"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Upload, Loader2, Sparkles, X, ImageIcon } from "lucide-react";
import { toast } from "@/components/ui/toaster";
import Image from "next/image";

const schema = z.object({
  name: z.string().min(1, "Product name required"),
  description: z.string().optional(),
  price: z.string().min(1, "Price required"),
  comparePrice: z.string().optional(),
  costPrice: z.string().optional(),
  sku: z.string().optional(),
  stockQuantity: z.string().default("0"),
  categoryId: z.string().optional(),
  tags: z.string().optional(),
  trackInventory: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

type FormData = z.infer<typeof schema>;

export default function NewProductPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { stockQuantity: "0", trackInventory: true, isActive: true },
  });

  const productName = watch("name");

  const handleImageUpload = async (files: FileList) => {
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", "kinta_products");
        const res = await fetch(`https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "kinta-platform"}/image/upload`, {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (data.secure_url) setImages((prev) => [...prev, data.secure_url]);
      }
      toast("Images uploaded!", "success");
    } catch (_e) {
      toast("Failed to upload images", "error");
    } finally {
      setUploading(false);
    }
  };

  const generateAIDescription = async () => {
    if (!productName) { toast("Enter a product name first", "warning"); return; }
    setGeneratingAI(true);
    try {
      const res = await fetch("/api/ai/generate-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: productName }),
      });
      const data = await res.json();
      if (data.description) {
        setValue("description", data.description);
        toast("AI description generated!", "success");
      }
    } catch (_e) {
      toast("Failed to generate description", "error");
    } finally {
      setGeneratingAI(false);
    }
  };

  const onSubmit = async (formData: FormData) => {
    setSaving(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          price: parseFloat(formData.price),
          comparePrice: formData.comparePrice ? parseFloat(formData.comparePrice) : undefined,
          costPrice: formData.costPrice ? parseFloat(formData.costPrice) : undefined,
          sku: formData.sku,
          stockQuantity: parseInt(formData.stockQuantity),
          categoryId: formData.categoryId || undefined,
          tags: formData.tags ? formData.tags.split(",").map((t) => t.trim()) : [],
          images,
          trackInventory: formData.trackInventory,
          isActive: formData.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? "Failed to create product", "error"); return; }
      toast("Product created successfully!", "success");
      router.push("/seller/products");
    } catch (_e) {
      toast("Failed to create product", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Add New Product</h1>
          <p className="text-slate-500 text-sm">Fill in the details to list your product</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main fields */}
          <div className="lg:col-span-2 space-y-5">
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-4">Product Information</h2>
              <div className="space-y-4">
                <div>
                  <label className="label">Product Name *</label>
                  <input {...register("name")} className={`input ${errors.name ? "input-error" : ""}`} placeholder="e.g. Nike Air Force 1 White" />
                  {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="label mb-0">Description</label>
                    <button type="button" onClick={generateAIDescription} disabled={generatingAI} className="btn-ghost btn-sm flex items-center gap-1.5 text-green-600">
                      {generatingAI ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                      AI Generate
                    </button>
                  </div>
                  <textarea {...register("description")} rows={5} className="input resize-none" placeholder="Describe your product..." />
                </div>

                <div>
                  <label className="label">Tags (comma-separated)</label>
                  <input {...register("tags")} className="input" placeholder="fashion, men, shoes, sneakers" />
                </div>
              </div>
            </div>

            {/* Pricing */}
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-4">Pricing</h2>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="label">Selling Price (GHS) *</label>
                  <input {...register("price")} type="number" step="0.01" className={`input ${errors.price ? "input-error" : ""}`} placeholder="0.00" />
                  {errors.price && <p className="mt-1 text-xs text-red-600">{errors.price.message}</p>}
                </div>
                <div>
                  <label className="label">Compare Price (GHS)</label>
                  <input {...register("comparePrice")} type="number" step="0.01" className="input" placeholder="0.00" />
                </div>
                <div>
                  <label className="label">Cost Price (GHS)</label>
                  <input {...register("costPrice")} type="number" step="0.01" className="input" placeholder="0.00" />
                </div>
              </div>
            </div>

            {/* Inventory */}
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-4">Inventory</h2>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="label">Stock Quantity</label>
                  <input {...register("stockQuantity")} type="number" className="input" />
                </div>
                <div>
                  <label className="label">SKU</label>
                  <input {...register("sku")} className="input" placeholder="SKU-001" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" {...register("trackInventory")} id="trackInventory" className="w-4 h-4 accent-green-600" />
                <label htmlFor="trackInventory" className="text-sm text-slate-700">Track inventory</label>
              </div>
            </div>
          </div>

          {/* Right sidebar */}
          <div className="space-y-5">
            {/* Images */}
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-4">Product Images</h2>
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => e.target.files && handleImageUpload(e.target.files)} />
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center cursor-pointer hover:border-green-400 hover:bg-green-50 transition-colors"
              >
                {uploading ? (
                  <Loader2 className="w-8 h-8 text-green-500 mx-auto animate-spin" />
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm text-slate-500">Click to upload images</p>
                    <p className="text-xs text-slate-400 mt-1">PNG, JPG up to 10MB each</p>
                  </>
                )}
              </div>
              {images.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {images.map((img, i) => (
                    <div key={i} className="relative aspect-square rounded-lg overflow-hidden group">
                      <Image src={img} alt={`Product ${i+1}`} fill className="object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages(images.filter((_, j) => j !== i))}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Status */}
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-4">Status</h2>
              <div className="flex items-center gap-3">
                <input type="checkbox" {...register("isActive")} id="isActive" className="w-4 h-4 accent-green-600" defaultChecked />
                <label htmlFor="isActive" className="text-sm text-slate-700">Active (visible to customers)</label>
              </div>
            </div>

            <button type="submit" disabled={saving} className="btn-primary btn w-full btn-lg">
              {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : "Publish Product"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
