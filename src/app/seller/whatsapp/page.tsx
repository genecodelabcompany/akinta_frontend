"use client";

import { useState, useEffect } from "react";
import { MessageSquare, Smartphone, CheckCircle, Settings, Zap, Copy, Check, ExternalLink } from "lucide-react";
import { toast } from "@/components/ui/toaster";
import { Spinner } from "@/components/ui/loading";

export default function SellerWhatsAppPage() {
  const [store, setStore] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [phone, setPhone] = useState("");
  const [botEnabled, setBotEnabled] = useState(false);
  const [catalogEnabled, setCatalogEnabled] = useState(true);
  const [orderNotifications, setOrderNotifications] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/seller/store")
      .then((r) => r.json())
      .then((d) => {
        setStore(d.store);
        setPhone(d.store?.whatsappNumber ?? "");
        setBotEnabled(d.store?.whatsappEnabled ?? false);
        setLoading(false);
      });
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const r = await fetch("/api/seller/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsappNumber: phone, whatsappEnabled: botEnabled }),
      });
      if (!r.ok) { toast("Save failed", "error"); return; }
      toast("WhatsApp settings saved!", "success");
    } catch (_e) {
      toast("Save failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const copyLink = () => {
    const link = `https://wa.me/${phone?.replace(/\D/g, "")}?text=Hi+I+want+to+shop+at+${store?.name}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast("WhatsApp link copied!", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">WhatsApp Store</h1>
          <p className="text-slate-500 text-sm">Enable customers to shop via WhatsApp</p>
        </div>
      </div>

      {/* Status banner */}
      <div className={`card border-2 ${botEnabled ? "border-green-300 bg-green-50" : "border-slate-200 bg-slate-50"}`}>
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${botEnabled ? "bg-green-100" : "bg-slate-100"}`}>
            <MessageSquare className={`w-6 h-6 ${botEnabled ? "text-green-600" : "text-slate-400"}`} />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-slate-900">WhatsApp Bot {botEnabled ? "Active" : "Inactive"}</h2>
            <p className="text-sm text-slate-500">{botEnabled ? `Customers can shop at ${store?.name} via WhatsApp` : "Enable the bot to start selling on WhatsApp"}</p>
          </div>
          <div className={`px-3 py-1.5 rounded-full text-xs font-bold ${botEnabled ? "bg-green-200 text-green-800" : "bg-slate-200 text-slate-600"}`}>
            {botEnabled ? "LIVE" : "INACTIVE"}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Configuration */}
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Settings className="w-4 h-4 text-slate-600" /> Bot Configuration
          </h2>
          <div className="space-y-4">
            <div>
              <label className="label">WhatsApp Business Number</label>
              <div className="flex gap-2">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input flex-1" placeholder="+233240000000" />
              </div>
              <p className="text-xs text-slate-400 mt-1">Must be a WhatsApp Business number</p>
            </div>

            <div className="space-y-3">
              <label className="label">Features</label>
              {[
                { label: "Enable WhatsApp Bot", desc: "Allow customers to browse & order via chat", value: botEnabled, set: setBotEnabled },
                { label: "Product Catalog", desc: "Show your products in WhatsApp catalog", value: catalogEnabled, set: setCatalogEnabled },
                { label: "Order Notifications", desc: "Send order updates via WhatsApp", value: orderNotifications, set: setOrderNotifications },
              ].map((toggle) => (
                <div key={toggle.label} className="flex items-start gap-3">
                  <button
                    onClick={() => toggle.set(!toggle.value)}
                    className={`mt-0.5 w-10 h-6 rounded-full transition-colors flex-shrink-0 relative ${toggle.value ? "bg-green-500" : "bg-slate-300"}`}
                  >
                    <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${toggle.value ? "translate-x-5" : "translate-x-1"}`} />
                  </button>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{toggle.label}</p>
                    <p className="text-xs text-slate-500">{toggle.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <button onClick={save} disabled={saving} className="btn btn-primary w-full">
              {saving ? <Spinner size="sm" /> : "Save Settings"}
            </button>
          </div>
        </div>

        {/* Info + Share */}
        <div className="space-y-4">
          <div className="card">
            <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-green-600" /> Customer Experience
            </h2>
            <div className="space-y-3 text-sm text-slate-600">
              {[
                { step: "1", text: "Customer sends a message to your WhatsApp number" },
                { step: "2", text: "Bot greets them with your store name and menu" },
                { step: "3", text: "They can browse categories, search products, and place orders" },
                { step: "4", text: "Checkout link redirects to secure KINTA payment" },
                { step: "5", text: "Order updates sent back via WhatsApp" },
              ].map((item) => (
                <div key={item.step} className="flex gap-3">
                  <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0">{item.step}</span>
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          {phone && (
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-3">Share Your Store Link</h2>
              <p className="text-sm text-slate-500 mb-3">Share this link on social media or your website to let customers start chatting:</p>
              <div className="flex gap-2">
                <button onClick={copyLink} className="btn btn-outline flex-1">
                  {copied ? <><Check className="w-4 h-4 text-green-500" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy WhatsApp Link</>}
                </button>
              </div>
            </div>
          )}

          <div className="card bg-yellow-50 border-yellow-200">
            <div className="flex gap-3">
              <Zap className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-yellow-900 text-sm">Pro Tip</p>
                <p className="text-sm text-yellow-700 mt-1">Sellers on the Pro plan get 2,000 WhatsApp messages per month and access to broadcast messaging for promotions.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
