import Link from "next/link";
import { PublicNavbar } from "@/components/layout/navbar";
import {
  ShoppingBag, MessageSquare, Shield, Zap, BarChart3,
  Star, ArrowRight, Check, Globe, Users, Package, CreditCard,
  ChevronRight, Search
} from "lucide-react";

const features = [
  { icon: MessageSquare, title: "WhatsApp Storefront", description: "Customers browse and buy directly through WhatsApp. Automated replies, live catalog, order tracking — all in chat.", color: "bg-green-100 text-green-600" },
  { icon: Shield, title: "Escrow Protection", description: "Funds held securely until delivery confirmed. Both parties protected with transparent dispute resolution.", color: "bg-blue-100 text-blue-600" },
  { icon: Zap, title: "AI-Powered Tools", description: "Generate product descriptions, source by image, get recommendations, detect fraud — powered by advanced AI.", color: "bg-yellow-100 text-yellow-600" },
  { icon: Search, title: "Image Sourcing", description: "Upload a product image and KINTA finds matching suppliers. Compare prices, MOQs, and shipping from global sources.", color: "bg-purple-100 text-purple-600" },
  { icon: CreditCard, title: "Paystack Payments", description: "Cards, mobile money, bank transfers with zero friction. Instant settlement, automatic escrow, transparent fees.", color: "bg-red-100 text-red-600" },
  { icon: BarChart3, title: "Revenue Analytics", description: "Deep insights into sales, commissions, customer LTV, and referrals. Data-driven growth decisions.", color: "bg-indigo-100 text-indigo-600" },
];

const stats = [
  { label: "Active Sellers", value: "10K+", icon: Users },
  { label: "Products Listed", value: "500K+", icon: Package },
  { label: "Orders Processed", value: "2M+", icon: ShoppingBag },
  { label: "Countries", value: "5+", icon: Globe },
];

const steps = [
  { step: "01", title: "Create Your Store", body: "Sign up, verify your business, and set up your store in minutes." },
  { step: "02", title: "List Your Products", body: "Add manually, import via CSV, or use AI image sourcing to find and list products." },
  { step: "03", title: "Sell Everywhere", body: "Customers find you on KINTA marketplace and your WhatsApp storefront simultaneously." },
  { step: "04", title: "Get Paid Securely", body: "Payments held in escrow, commissions auto-deducted, funds released after delivery." },
];

const testimonials = [
  { name: "Ama Osei", role: "Fashion Seller, Accra", body: "KINTA changed everything for me. My WhatsApp store gets 3x more orders than my physical shop.", avatar: "AO" },
  { name: "Kwame Asante", role: "Electronics Retailer", body: "The escrow system gives my customers confidence to pay. Disputes dropped by 90%.", avatar: "KA" },
  { name: "Abena Mensah", role: "Wholesale Supplier", body: "Image sourcing helps me find suppliers in 2 minutes instead of 2 days. Game changer.", avatar: "AM" },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      <PublicNavbar />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-500/20 rounded-full text-green-400 text-sm font-medium mb-8">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              Africa&apos;s Commerce Operating System
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold leading-tight mb-6">
              Sell Smarter.<br />
              <span className="text-green-400">Ship Faster.</span><br />
              Get Paid Safely.
            </h1>
            <p className="text-xl text-slate-300 mb-10 max-w-2xl">
              KINTA powers African commerce — from WhatsApp storefronts to Paystack escrow, AI product sourcing, and real-time logistics. One platform, every channel.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/signup?role=SELLER" className="btn btn-primary btn-lg group">
                Start Selling Free
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="/shop" className="btn btn-lg border border-white/30 text-white hover:bg-white/10">
                Shop on KINTA
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-6 mt-10 text-sm text-slate-400">
              <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-green-400" /> Free to start</span>
              <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-green-400" /> No setup fees</span>
              <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-green-400" /> Paystack payments</span>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map((s) => (
                <div key={s.label} className="flex items-center gap-3">
                  <s.icon className="w-8 h-8 text-green-400 flex-shrink-0" />
                  <div>
                    <div className="text-2xl font-bold">{s.value}</div>
                    <div className="text-slate-400 text-sm">{s.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Everything You Need to Sell</h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">From product listing to payment settlement, KINTA handles every step.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="card hover:shadow-md transition-shadow">
                <div className={`w-12 h-12 rounded-xl ${f.color} flex items-center justify-center mb-4`}>
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">How KINTA Works</h2>
            <p className="text-lg text-slate-500">Get your store live in under 30 minutes</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <div key={s.step} className="relative">
                <div className="text-6xl font-black text-slate-100 mb-4">{s.step}</div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{s.title}</h3>
                <p className="text-slate-500 text-sm">{s.body}</p>
                {i < steps.length - 1 && <ChevronRight className="hidden lg:block absolute -right-4 top-8 text-slate-300 w-6 h-6" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Loved by African Sellers</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.name} className="card">
                <div className="flex items-center gap-1 mb-4">
                  {[1,2,3,4,5].map((i) => <Star key={i} className="w-4 h-4 text-yellow-400 fill-current" />)}
                </div>
                <p className="text-slate-600 text-sm mb-6 leading-relaxed">&ldquo;{t.body}&rdquo;</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-green-700 font-bold text-sm">{t.avatar}</span>
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 text-sm">{t.name}</p>
                    <p className="text-slate-500 text-xs">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-green-600">
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <h2 className="text-4xl font-bold mb-4">Ready to Grow Your Business?</h2>
          <p className="text-green-100 text-lg mb-10">Join thousands of African sellers using KINTA.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/signup?role=SELLER" className="btn btn-lg bg-white text-green-700 hover:bg-green-50">
              Start Selling — It&apos;s Free <ArrowRight className="w-5 h-5" />
            </Link>
            <Link href="/pricing" className="btn btn-lg border border-white/40 text-white hover:bg-white/10">View Pricing</Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-10 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">K</span>
                </div>
                <span className="text-xl font-bold">KINTA</span>
              </div>
              <p className="text-slate-400 text-sm">Africa&apos;s Commerce Operating System</p>
            </div>
            {[
              { title: "Platform", links: ["Marketplace", "Seller Dashboard", "WhatsApp Store", "AI Tools"] },
              { title: "Company", links: ["About", "Blog", "Careers", "Contact"] },
              { title: "Support", links: ["Documentation", "API Reference", "Community", "Status"] },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="font-semibold mb-4 text-sm uppercase tracking-wide text-slate-300">{col.title}</h4>
                <ul className="space-y-2">
                  {col.links.map((l) => (
                    <li key={l}><Link href="#" className="text-slate-400 text-sm hover:text-white transition-colors">{l}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-slate-400 text-sm">© 2024 KINTA. All rights reserved.</p>
            <div className="flex items-center gap-6 text-slate-400 text-sm">
              <Link href="/privacy" className="hover:text-white">Privacy</Link>
              <Link href="/terms" className="hover:text-white">Terms</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
