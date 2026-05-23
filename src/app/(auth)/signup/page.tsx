"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Loader2, Store, ShoppingBag, Truck } from "lucide-react";
import { toast } from "@/components/ui/toaster";

const schema = z.object({
  firstName: z.string().min(1, "First name required"),
  lastName: z.string().min(1, "Last name required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["CUSTOMER", "SELLER", "LOGISTICS"]),
  businessName: z.string().optional(),
  referralCode: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const roles = [
  { value: "CUSTOMER", label: "Customer", description: "Browse and buy products", icon: ShoppingBag, color: "border-blue-500 bg-blue-50 text-blue-700" },
  { value: "SELLER", label: "Seller", description: "Open a store and sell", icon: Store, color: "border-green-500 bg-green-50 text-green-700" },
  { value: "LOGISTICS", label: "Logistics Partner", description: "Deliver orders and earn", icon: Truck, color: "border-purple-500 bg-purple-50 text-purple-700" },
];

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultRole = (searchParams.get("role") as any) ?? "CUSTOMER";
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: defaultRole },
  });

  const selectedRole = watch("role");

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();

      if (!res.ok) {
        toast(result.error ?? "Registration failed", "error");
        setLoading(false);
        return;
      }

      // Auto sign in
      await signIn("credentials", { email: data.email, password: data.password, redirect: false });

      const redirectMap: Record<string, string> = {
        SELLER: "/seller",
        LOGISTICS: "/logistics",
        CUSTOMER: "/shop",
      };

      toast("Welcome to KINTA! Your account is ready.", "success");
      router.push(redirectMap[data.role] ?? "/shop");
    } catch (_e) {
      toast("Something went wrong. Please try again.", "error");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-slate-900 to-slate-800 flex-col justify-center p-12 text-white">
        <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center mb-6">
          <span className="text-white font-black text-3xl">K</span>
        </div>
        <h1 className="text-4xl font-bold mb-4">Join KINTA Today</h1>
        <p className="text-slate-300 mb-8">Africa&apos;s most complete commerce platform.</p>
        <ul className="space-y-4 text-slate-300 text-sm">
          {["Free to start — no credit card needed", "WhatsApp storefront included", "Paystack escrow payments", "AI tools and image sourcing", "Real-time delivery tracking"].map((f) => (
            <li key={f} className="flex items-center gap-2">
              <span className="w-5 h-5 bg-green-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-green-400 text-xs">✓</span>
              </span>
              {f}
            </li>
          ))}
        </ul>
      </div>

      {/* Form */}
      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-md py-8">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">K</span>
            </div>
            <span className="text-xl font-bold text-slate-900">KINTA</span>
          </div>

          <h2 className="text-3xl font-bold text-slate-900 mb-2">Create your account</h2>
          <p className="text-slate-500 mb-8">
            Already have an account?{" "}
            <Link href="/login" className="text-green-600 font-medium hover:underline">Sign in</Link>
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Role selector */}
            <div>
              <label className="label">I want to...</label>
              <div className="grid grid-cols-3 gap-3">
                {roles.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setValue("role", r.value as any)}
                    className={`p-3 rounded-xl border-2 text-center transition-all ${
                      selectedRole === r.value ? r.color : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <r.icon className="w-5 h-5 mx-auto mb-1" />
                    <div className="text-xs font-semibold">{r.label}</div>
                    <div className="text-xs opacity-70 hidden sm:block">{r.description}</div>
                  </button>
                ))}
              </div>
              {errors.role && <p className="mt-1.5 text-xs text-red-600">{errors.role.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">First name</label>
                <input {...register("firstName")} className={`input ${errors.firstName ? "input-error" : ""}`} placeholder="Ama" />
                {errors.firstName && <p className="mt-1 text-xs text-red-600">{errors.firstName.message}</p>}
              </div>
              <div>
                <label className="label">Last name</label>
                <input {...register("lastName")} className={`input ${errors.lastName ? "input-error" : ""}`} placeholder="Osei" />
                {errors.lastName && <p className="mt-1 text-xs text-red-600">{errors.lastName.message}</p>}
              </div>
            </div>

            {selectedRole === "SELLER" && (
              <div>
                <label className="label">Business / Store Name</label>
                <input {...register("businessName")} className="input" placeholder="Ama Fashion Store" />
              </div>
            )}

            <div>
              <label className="label">Email address</label>
              <input {...register("email")} type="email" className={`input ${errors.email ? "input-error" : ""}`} placeholder="ama@example.com" />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
            </div>

            <div>
              <label className="label">Phone number <span className="text-slate-400 font-normal">(optional)</span></label>
              <input {...register("phone")} type="tel" className="input" placeholder="+233 24 000 0000" />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  {...register("password")}
                  type={showPassword ? "text" : "password"}
                  className={`input pr-10 ${errors.password ? "input-error" : ""}`}
                  placeholder="Min 8 characters"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
            </div>

            <div>
              <label className="label">Referral code <span className="text-slate-400 font-normal">(optional)</span></label>
              <input {...register("referralCode")} className="input" placeholder="KINTA-XXXXXX" />
            </div>

            <button type="submit" disabled={loading} className="btn-primary btn w-full btn-lg">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating account...</> : "Create Account — Free"}
            </button>

            <p className="text-xs text-slate-400 text-center">
              By creating an account, you agree to our{" "}
              <Link href="/terms" className="underline">Terms</Link> and{" "}
              <Link href="/privacy" className="underline">Privacy Policy</Link>.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupForm />
    </Suspense>
  );
}
