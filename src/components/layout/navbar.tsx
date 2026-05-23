"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState } from "react";
import { Menu, X, ShoppingCart, Bell, User, ChevronDown, Store, Shield } from "lucide-react";
import { usePathname } from "next/navigation";

export function PublicNavbar() {
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { label: "Features", href: "/#features" },
    { label: "Pricing", href: "/pricing" },
    { label: "How It Works", href: "/#how-it-works" },
    { label: "Contact", href: "/contact" },
  ];

  const dashboardHref = session?.user?.role
    ? { SELLER: "/seller", ADMIN: "/admin", LOGISTICS: "/logistics", CUSTOMER: "/shop" }[session.user.role] ?? "/shop"
    : null;

  return (
    <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">K</span>
            </div>
            <span className="text-xl font-bold text-slate-900">KINTA</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
                {l.label}
              </Link>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            {session?.user ? (
              <>
                <Link href={dashboardHref ?? "/shop"} className="btn-outline btn-sm hidden sm:flex">
                  Dashboard
                </Link>
                <Link href="/shop/cart" className="relative p-2 hover:bg-slate-100 rounded-lg">
                  <ShoppingCart className="w-5 h-5 text-slate-700" />
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="btn-ghost btn-sm hidden sm:flex">Sign In</Link>
                <Link href="/signup" className="btn-primary btn-sm">Get Started</Link>
              </>
            )}
            <button
              className="p-2 hover:bg-slate-100 rounded-lg md:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 animate-slide-up">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="block py-2 text-sm font-medium text-slate-600" onClick={() => setMobileOpen(false)}>
              {l.label}
            </Link>
          ))}
          {!session?.user && (
            <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
              <Link href="/login" className="btn-outline">Sign In</Link>
              <Link href="/signup" className="btn-primary">Get Started Free</Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}

export function DashboardTopbar({ title }: { title?: string }) {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 h-16 flex items-center px-6 justify-between">
      <div className="flex items-center gap-3">
        {title && <h1 className="text-lg font-semibold text-slate-900">{title}</h1>}
      </div>
      <div className="flex items-center gap-3">
        <Link href="/notifications" className="relative p-2 hover:bg-slate-100 rounded-lg">
          <Bell className="w-5 h-5 text-slate-600" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-green-500 rounded-full" />
        </Link>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer">
          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
            <span className="text-green-700 font-semibold text-sm">
              {session?.user?.firstName?.[0] ?? "U"}
            </span>
          </div>
          <span className="text-sm font-medium text-slate-700 hidden sm:block">
            {session?.user?.firstName}
          </span>
          <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" />
        </div>
      </div>
    </header>
  );
}

export function CustomerBottomNav() {
  const pathname = usePathname();

  const items = [
    { label: "Home", href: "/shop", icon: Store },
    { label: "Search", href: "/shop/search", icon: X },
    { label: "Cart", href: "/shop/cart", icon: ShoppingCart },
    { label: "Orders", href: "/shop/orders", icon: Shield },
    { label: "Profile", href: "/shop/profile", icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 md:hidden">
      <div className="flex items-center justify-around h-16">
        {items.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/shop" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-3 py-2 ${isActive ? "text-green-600" : "text-slate-500"}`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
