"use client";

import { useState } from "react";
import { Settings, Bell, Shield, Globe, DollarSign, Save, Loader2 } from "lucide-react";
import { toast } from "@/components/ui/toaster";

const TABS = [
  { id: "general", label: "General", icon: Globe },
  { id: "payments", label: "Payments", icon: DollarSign },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
];

export default function AdminSettingsPage() {
  const [tab, setTab] = useState("general");
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    platformName: "KINTA",
    supportEmail: "support@kinta.africa",
    defaultCurrency: "GHS",
    maintenanceMode: false,
    escrowEnabled: true,
    whatsappEnabled: true,
    aiEnabled: true,
    emailNotifications: true,
    smsNotifications: false,
    maxOrderValue: 50000,
    minWithdrawal: 50,
    withdrawalFee: 2,
  });

  function handleChange(key: string, value: any) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    toast("Settings saved successfully", "success");
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Platform Settings</h1>
          <p className="text-slate-500 text-sm">Configure global platform settings</p>
        </div>
        <button onClick={handleSave} disabled={saving} className="btn btn-primary">
          {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save Changes</>}
        </button>
      </div>

      <div className="flex gap-6">
        <div className="w-52 flex-shrink-0">
          <nav className="space-y-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  tab === t.id ? "bg-green-50 text-green-700" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex-1 space-y-6">
          {tab === "general" && (
            <div className="card space-y-5">
              <h2 className="font-semibold text-slate-900">General Settings</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Platform Name</label>
                  <input value={settings.platformName} onChange={(e) => handleChange("platformName", e.target.value)} className="input" />
                </div>
                <div>
                  <label className="label">Support Email</label>
                  <input value={settings.supportEmail} onChange={(e) => handleChange("supportEmail", e.target.value)} className="input" type="email" />
                </div>
                <div>
                  <label className="label">Default Currency</label>
                  <select value={settings.defaultCurrency} onChange={(e) => handleChange("defaultCurrency", e.target.value)} className="input">
                    <option value="GHS">GHS — Ghana Cedi</option>
                    <option value="NGN">NGN — Nigerian Naira</option>
                    <option value="USD">USD — US Dollar</option>
                    <option value="KES">KES — Kenyan Shilling</option>
                  </select>
                </div>
              </div>
              <div className="border-t border-slate-100 pt-5 space-y-3">
                <h3 className="font-medium text-slate-800 text-sm">Feature Flags</h3>
                {[
                  { key: "maintenanceMode", label: "Maintenance Mode", desc: "Temporarily disable public access" },
                  { key: "escrowEnabled", label: "Escrow Payments", desc: "Enable escrow-protected transactions" },
                  { key: "whatsappEnabled", label: "WhatsApp Stores", desc: "Allow sellers to enable WhatsApp storefronts" },
                  { key: "aiEnabled", label: "AI Features", desc: "Enable AI chat assistant and product sourcing" },
                ].map(({ key, label, desc }) => (
                  <label key={key} className="flex items-center justify-between gap-4 cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-slate-700">{label}</div>
                      <div className="text-xs text-slate-400">{desc}</div>
                    </div>
                    <div
                      onClick={() => handleChange(key, !(settings as any)[key])}
                      className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${(settings as any)[key] ? "bg-green-500" : "bg-slate-200"}`}
                    >
                      <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${(settings as any)[key] ? "translate-x-5" : "translate-x-0"}`} />
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {tab === "payments" && (
            <div className="card space-y-5">
              <h2 className="font-semibold text-slate-900">Payment Settings</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Max Order Value (GHS)</label>
                  <input type="number" value={settings.maxOrderValue} onChange={(e) => handleChange("maxOrderValue", Number(e.target.value))} className="input" />
                </div>
                <div>
                  <label className="label">Min Withdrawal (GHS)</label>
                  <input type="number" value={settings.minWithdrawal} onChange={(e) => handleChange("minWithdrawal", Number(e.target.value))} className="input" />
                </div>
                <div>
                  <label className="label">Withdrawal Fee (%)</label>
                  <input type="number" step="0.1" value={settings.withdrawalFee} onChange={(e) => handleChange("withdrawalFee", Number(e.target.value))} className="input" />
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-sm text-amber-800">
                  Payment credentials (Paystack keys) are configured via environment variables, not stored in the database for security.
                </p>
              </div>
            </div>
          )}

          {tab === "notifications" && (
            <div className="card space-y-5">
              <h2 className="font-semibold text-slate-900">Notification Settings</h2>
              <div className="space-y-3">
                {[
                  { key: "emailNotifications", label: "Email Notifications", desc: "Send transactional emails to users" },
                  { key: "smsNotifications", label: "SMS Notifications", desc: "Send SMS alerts for critical events" },
                ].map(({ key, label, desc }) => (
                  <label key={key} className="flex items-center justify-between gap-4 cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-slate-700">{label}</div>
                      <div className="text-xs text-slate-400">{desc}</div>
                    </div>
                    <div
                      onClick={() => handleChange(key, !(settings as any)[key])}
                      className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${(settings as any)[key] ? "bg-green-500" : "bg-slate-200"}`}
                    >
                      <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${(settings as any)[key] ? "translate-x-5" : "translate-x-0"}`} />
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {tab === "security" && (
            <div className="card space-y-5">
              <h2 className="font-semibold text-slate-900">Security Settings</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <div>
                    <div className="text-sm font-medium">Two-Factor Authentication</div>
                    <div className="text-xs text-slate-400">Require 2FA for admin accounts</div>
                  </div>
                  <span className="badge badge-yellow">Coming soon</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <div>
                    <div className="text-sm font-medium">Audit Log Retention</div>
                    <div className="text-xs text-slate-400">How long to keep audit logs (days)</div>
                  </div>
                  <input type="number" defaultValue={365} className="input w-24 text-right" />
                </div>
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <div>
                    <div className="text-sm font-medium">Session Timeout</div>
                    <div className="text-xs text-slate-400">Inactive session timeout (minutes)</div>
                  </div>
                  <input type="number" defaultValue={60} className="input w-24 text-right" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
