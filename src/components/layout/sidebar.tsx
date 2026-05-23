"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard, Package, ShoppingBag, Users, BarChart3, Wallet,
  Settings, LogOut, MessageSquare, Truck, Shield, Zap, Search,
  Bell, Gift, CreditCard, Star, Tag, HelpCircle, Home, ChevronDown,
  Store, FileText, AlertCircle, DollarSign, Globe
} from "lucide-react";
import { useState } from "react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
  children?: NavItem[];
}

const sellerNav: NavItem[] = [
  { label: "Dashboard", href: "/seller", icon: LayoutDashboard },
  { label: "Products", href: "/seller/products", icon: Package },
  { label: "Orders", href: "/seller/orders", icon: ShoppingBag },
  { label: "Inventory", href: "/seller/inventory", icon: FileText },
  { label: "Analytics", href: "/seller/analytics", icon: BarChart3 },
  { label: "Wallet & Payments", href: "/seller/wallet", icon: Wallet },
  { label: "Escrow", href: "/seller/escrow", icon: Shield },
  { label: "WhatsApp Store", href: "/seller/whatsapp", icon: MessageSquare },
  { label: "AI Tools", href: "/seller/ai", icon: Zap },
  { label: "Sourcing", href: "/seller/sourcing", icon: Search },
  { label: "Shipping", href: "/seller/shipping", icon: Truck },
  { label: "Customers", href: "/seller/customers", icon: Users },
  { label: "Marketing", href: "/seller/marketing", icon: Tag },
  { label: "Commissions", href: "/seller/commissions", icon: DollarSign },
  { label: "Referrals", href: "/seller/referrals", icon: Gift },
  { label: "Subscription", href: "/seller/subscription", icon: CreditCard },
  { label: "Settings", href: "/seller/settings", icon: Settings },
  { label: "Support", href: "/seller/support", icon: HelpCircle },
];

const adminNav: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Sellers", href: "/admin/sellers", icon: Store },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Transactions", href: "/admin/transactions", icon: CreditCard },
  { label: "Escrow", href: "/admin/escrow", icon: Shield },
  { label: "Disputes", href: "/admin/disputes", icon: AlertCircle },
  { label: "Logistics", href: "/admin/logistics", icon: Truck },
  { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { label: "Commissions", href: "/admin/commissions", icon: DollarSign },
  { label: "Pricing Plans", href: "/admin/plans", icon: Tag },
  { label: "Referrals", href: "/admin/referrals", icon: Gift },
  { label: "Sourcing", href: "/admin/sourcing", icon: Search },
  { label: "System Health", href: "/admin/health", icon: Globe },
  { label: "Audit Logs", href: "/admin/audit", icon: FileText },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

const logisticsNav: NavItem[] = [
  { label: "Dashboard", href: "/logistics", icon: LayoutDashboard },
  { label: "Deliveries", href: "/logistics/deliveries", icon: Truck },
  { label: "Earnings", href: "/logistics/earnings", icon: Wallet },
  { label: "Completed", href: "/logistics/completed", icon: Star },
  { label: "Support", href: "/logistics/support", icon: HelpCircle },
  { label: "Settings", href: "/logistics/settings", icon: Settings },
];

function NavLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const pathname = usePathname();
  const isActive = pathname === item.href || (item.href !== "/seller" && item.href !== "/admin" && item.href !== "/logistics" && pathname.startsWith(item.href));

  return (
    <Link
      href={item.href}
      className={`sidebar-link ${isActive ? "sidebar-link-active" : ""} ${collapsed ? "justify-center px-2" : ""}`}
      title={collapsed ? item.label : undefined}
    >
      <item.icon className="w-5 h-5 flex-shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && item.badge && (
        <span className="ml-auto bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full">
          {item.badge}
        </span>
      )}
    </Link>
  );
}

interface SidebarProps {
  role: "seller" | "admin" | "logistics";
}

export function DashboardSidebar({ role }: SidebarProps) {
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = { seller: sellerNav, admin: adminNav, logistics: logisticsNav }[role];

  const roleLabels = {
    seller: "Seller Portal",
    admin: "Admin Portal",
    logistics: "Logistics Portal",
  };

  return (
    <aside className={`sidebar transition-all duration-300 ${collapsed ? "w-16" : "w-64"}`}>
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 h-16 border-b border-white/10 flex-shrink-0 ${collapsed ? "justify-center" : ""}`}>
        <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-sm">K</span>
        </div>
        {!collapsed && (
          <div>
            <span className="text-white font-bold text-lg">KINTA</span>
            <p className="text-slate-400 text-xs">{roleLabels[role]}</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 scrollbar-thin space-y-0.5">
        {navItems.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} />
        ))}
      </nav>

      {/* User + Logout */}
      <div className={`border-t border-white/10 p-3 flex-shrink-0 ${collapsed ? "flex justify-center" : ""}`}>
        {!collapsed && session?.user && (
          <div className="px-2 py-2 mb-2">
            <p className="text-sm font-medium text-white truncate">
              {session.user.firstName} {session.user.lastName}
            </p>
            <p className="text-xs text-slate-400 truncate">{session.user.email}</p>
          </div>
        )}
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className={`sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-500/10 ${collapsed ? "justify-center px-2" : ""}`}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
