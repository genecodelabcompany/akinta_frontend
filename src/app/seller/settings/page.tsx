"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Store, User, Shield, Camera, Loader2 } from "lucide-react";
import { toast } from "@/components/ui/toaster";
import { Spinner } from "@/components/ui/loading";

export default function SellerSettingsPage() {
  const { data: session } = useSession();
  const [tab, setTab] = useState<"store" | "profile" | "security">("store");
  const [store, setStore] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [storeName, setStoreName] = useState("");
  const [storeDesc, setStoreDesc] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    fetch("/api/seller/store")
      .then((r) => r.json())
      .then((d) => {
        setStore(d.store);
        setStoreName(d.store?.name ?? "");
        setStoreDesc(d.store?.description ?? "");
        setFirstName(session?.user?.firstName ?? "");
        setLastName(session?.user?.lastName ?? "");
        setLoading(false);
      });
  }, [session]);

  const saveStore = async () => {
    setSaving(true);
    try {
      const r = await fetch("/api/seller/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: storeName, description: storeDesc }),
      });
      if (!r.ok) { toast("Save failed", "error"); return; }
      toast("Store settings saved!", "success");
    } catch (_e) {
      toast("Save failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async () => {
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
      toast("Save failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    if (!oldPassword || !newPassword) { toast("Fill in all fields", "warning"); return; }
    setSaving(true);
    try {
      const r = await fetch("/api/user/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      const d = await r.json();
      if (!r.ok) { toast(d.error ?? "Failed", "error"); return; }
      toast("Password changed!", "success");
      setOldPassword(""); setNewPassword("");
    } catch (_e) {
      toast("Failed", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="text-slate-500 text-sm">Manage your store and account</p>
        </div>
      </div>

      <div className="flex gap-2">
        {(["store", "profile", "security"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${tab === t ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "store" && (
        <div className="card space-y-5 max-w-2xl">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Store className="w-4 h-4 text-green-600" /> Store Settings</h2>
          <div>
            <label className="label">Store Name</label>
            <input value={storeName} onChange={(e) => setStoreName(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Store Description</label>
            <textarea value={storeDesc} onChange={(e) => setStoreDesc(e.target.value)} rows={4} className="input resize-none" placeholder="Tell customers what you sell..." />
          </div>
          <div>
            <label className="label">Store Slug</label>
            <input value={store?.slug ?? ""} disabled className="input opacity-60 cursor-not-allowed" />
            <p className="text-xs text-slate-400 mt-1">Your store URL: kinta.africa/shop/{store?.slug}</p>
          </div>
          <button onClick={saveStore} disabled={saving} className="btn btn-primary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Store Settings"}
          </button>
        </div>
      )}

      {tab === "profile" && (
        <div className="card space-y-5 max-w-2xl">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2"><User className="w-4 h-4 text-blue-600" /> Profile Settings</h2>
          <div className="grid sm:grid-cols-2 gap-4">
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
          <div>
            <label className="label">Email</label>
            <input value={session?.user?.email ?? ""} disabled className="input opacity-60 cursor-not-allowed" />
            <p className="text-xs text-slate-400 mt-1">Contact support to change your email</p>
          </div>
          <button onClick={saveProfile} disabled={saving} className="btn btn-primary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Profile"}
          </button>
        </div>
      )}

      {tab === "security" && (
        <div className="card space-y-5 max-w-2xl">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Shield className="w-4 h-4 text-purple-600" /> Security</h2>
          <div>
            <label className="label">Current Password</label>
            <input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">New Password</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input" />
            <p className="text-xs text-slate-400 mt-1">Minimum 8 characters</p>
          </div>
          <button onClick={changePassword} disabled={saving} className="btn btn-primary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Change Password"}
          </button>
        </div>
      )}
    </div>
  );
}
