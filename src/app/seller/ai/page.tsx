"use client";

import { useState } from "react";
import { Sparkles, Loader2, Copy, Check, MessageSquare, Package, BarChart3, Shield } from "lucide-react";
import { toast } from "@/components/ui/toaster";

export default function SellerAIToolsPage() {
  const [tab, setTab] = useState<"description" | "chat">("description");
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [generated, setGenerated] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [chatMsg, setChatMsg] = useState("");
  const [chatHistory, setChatHistory] = useState<{ role: "user" | "ai"; text: string }[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  const generateDescription = async () => {
    if (!productName) { toast("Enter a product name", "warning"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/ai/generate-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: productName, category, price: price ? parseFloat(price) : undefined }),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error ?? "Failed", "error"); return; }
      setGenerated(data.description);
    } catch (_e) {
      toast("AI service unavailable", "error");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generated);
    setCopied(true);
    toast("Copied to clipboard!", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  const sendChat = async () => {
    if (!chatMsg.trim()) return;
    const msg = chatMsg;
    setChatMsg("");
    setChatHistory((prev) => [...prev, { role: "user", text: msg }]);
    setChatLoading(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, context: { type: "SELLER" } }),
      });
      const data = await res.json();
      setChatHistory((prev) => [...prev, { role: "ai", text: data.response ?? "Sorry, I could not process that." }]);
    } catch (_e) {
      setChatHistory((prev) => [...prev, { role: "ai", text: "AI service unavailable. Please try again." }]);
    } finally {
      setChatLoading(false);
    }
  };

  const aiTools = [
    { icon: Package, title: "Product Descriptions", desc: "Generate SEO-friendly descriptions", action: () => setTab("description") },
    { icon: MessageSquare, title: "Seller Assistant", desc: "Ask anything about your store", action: () => setTab("chat") },
  ];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Tools</h1>
          <p className="text-slate-500 text-sm">Supercharge your store with artificial intelligence</p>
        </div>
      </div>

      {/* Tool cards */}
      <div className="grid sm:grid-cols-2 gap-4">
        {aiTools.map((tool) => (
          <button key={tool.title} onClick={tool.action} className="card text-left hover:shadow-md hover:border-green-300 transition-all">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <tool.icon className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">{tool.title}</h3>
                <p className="text-sm text-slate-500">{tool.desc}</p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button onClick={() => setTab("description")} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === "description" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>
          Product Descriptions
        </button>
        <button onClick={() => setTab("chat")} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === "chat" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>
          AI Assistant
        </button>
      </div>

      {tab === "description" && (
        <div className="card space-y-4">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-500" /> Generate Product Description
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Product Name *</label>
              <input value={productName} onChange={(e) => setProductName(e.target.value)} className="input" placeholder="e.g. Nike Air Force 1 White" />
            </div>
            <div>
              <label className="label">Category</label>
              <input value={category} onChange={(e) => setCategory(e.target.value)} className="input" placeholder="e.g. Sneakers, Fashion" />
            </div>
          </div>
          <div>
            <label className="label">Price (GHS)</label>
            <input value={price} onChange={(e) => setPrice(e.target.value)} type="number" className="input max-w-xs" placeholder="350" />
          </div>
          <button onClick={generateDescription} disabled={loading} className="btn-primary btn">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</> : <><Sparkles className="w-4 h-4" /> Generate Description</>}
          </button>

          {generated && (
            <div className="bg-slate-50 rounded-xl p-4 relative">
              <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans">{generated}</pre>
              <button onClick={copyToClipboard} className="absolute top-3 right-3 p-2 bg-white rounded-lg border border-slate-200 hover:border-green-400 transition-colors">
                {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-slate-500" />}
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "chat" && (
        <div className="card flex flex-col" style={{ height: "500px" }}>
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-green-500" /> KINTA AI Assistant
          </h2>
          <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1 scrollbar-thin">
            {chatHistory.length === 0 && (
              <div className="text-center text-slate-400 text-sm py-8">
                <Sparkles className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                Ask me anything about your store, products, pricing, or marketing!
              </div>
            )}
            {chatHistory.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${msg.role === "user" ? "bg-green-600 text-white" : "bg-slate-100 text-slate-800"}`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 rounded-2xl px-4 py-3 text-sm flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-slate-400" /> Thinking...
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <input
              value={chatMsg}
              onChange={(e) => setChatMsg(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
              className="input flex-1"
              placeholder="Ask about your store, products, or sales tips..."
            />
            <button onClick={sendChat} disabled={chatLoading || !chatMsg.trim()} className="btn-primary btn px-4">Send</button>
          </div>
        </div>
      )}
    </div>
  );
}
