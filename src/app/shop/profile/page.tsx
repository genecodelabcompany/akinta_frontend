"use client";

import { useSession, signOut } from "next-auth/react";
import { useState } from "react";
import Link from "next/link";
import { User, ShoppingBag, Heart, MapPin, Bell, LogOut, ChevronRight, Shield } from "lucide-react";
import { toast } from "@/components/ui/toaster";
import { Loader2 } from "lucide-react";

const MENU_ITEMS = [
  { icon: ShoppingBag, label: "My Orders", href: "/shop/orders" },
  { icon: MapPin, label: "Saved Addresses", href: "#" },
  { icon: Bell, label: "Notifications", href: "#" },
  { icon: Shield, label: "Security", href: "#" },
];

export default function CustomerProfilePage() {
  const { data: session } = useSession();
  const [firstName, setFirstName] = useState(session?.user?.firstName ?? "");
  const [lastName, setLastName] = useState(session?.user?.lastName ?? "");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const r = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, phone }),
      });
      if (!r.ok) { toast("Save failed", "error"); return; }
      toast("Profile updated!", "success");
    } catch (_e) {
      toast("Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-8 space-y-6">
      {/* Avatar + name */}
      <div className="card text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl font-bold text-green-700">{session?.user?.firstName?.[0] ?? "?"}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-900">{session?.user?.firstName} {session?.user?.lastName}</h1>
        <p className="text-slate-500 text-sm">{session?.user?.email}</p>
      </div>

      {/* Edit profile */}
      <div className="card space-y-4">
        <h2 className="font-semibold text-slate-900">Edit Profile</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">First Name</label>
            <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Last Name</label>
            <input value={lastName} onChange={(e) => setLastName(e.target.value)} className="input" />
          </div>
        </div>
        <div>
          <label className="label">Phone Number</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" placeholder="+233..." />
        </div>
        <button onClick={save} disabled={saving} className="btn btn-primary w-full">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Changes"}
        </button>
      </div>

      {/* Menu */}
      <div className="card p-0 overflow-hidden">
        {MENU_ITEMS.map((item, i) => (
          <Link
            key={item.label}
            href={item.href}
            className={`flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors ${i < MENU_ITEMS.length - 1 ? "border-b border-slate-100" : ""}`}
          >
            <div className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center">
              <item.icon className="w-4 h-4 text-slate-600" />
            </div>
            <span className="flex-1 font-medium text-slate-900 text-sm">{item.label}</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        ))}
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="w-full flex items-center gap-3 p-4 hover:bg-red-50 transition-colors text-left"
        >
          <div className="w-9 h-9 bg-red-50 rounded-xl flex items-center justify-center">
            <LogOut className="w-4 h-4 text-red-600" />
          </div>
          <span className="flex-1 font-medium text-red-600 text-sm">Sign Out</span>
        </button>
      </div>
    </div>
  );
}
