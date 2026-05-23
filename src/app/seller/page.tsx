"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag, Package, DollarSign, Shield, TrendingUp, Plus,
  ArrowRight, Clock, CheckCircle, AlertCircle, Zap
} from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { formatCurrency, formatDate } from "@/lib/utils/helpers";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function SellerDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/seller/dashboard")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Spinner size="lg" />
    </div>
  );

  const metrics = data?.metrics ?? {};
  const recentOrders = data?.recentOrders ?? [];
  const store = data?.store;
  const subscription = data?.subscription;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">
            {store?.name} · {subscription?.plan?.name ?? "Free"} Plan
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/seller/products/new" className="btn-primary btn">
            <Plus className="w-4 h-4" /> Add Product
          </Link>
        </div>
      </div>

      {/* Quick actions */}
      {!data?.store?.whatsappEnabled && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Zap className="w-5 h-5 text-green-600" />
            <div>
              <p className="font-medium text-green-800 text-sm">Enable WhatsApp Store</p>
              <p className="text-green-600 text-xs">Reach customers directly on WhatsApp</p>
            </div>
          </div>
          <Link href="/seller/whatsapp" className="btn-sm btn bg-green-600 text-white hover:bg-green-700">Enable</Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Orders"
          value={metrics.totalOrders ?? 0}
          change={12}
          changeLabel="vs last month"
          icon={<ShoppingBag className="w-5 h-5 text-blue-600" />}
          iconBg="bg-blue-100"
        />
        <StatCard
          title="Total Revenue"
          value={`GHS ${(metrics.totalRevenue ?? 0).toLocaleString()}`}
          change={8}
          changeLabel="vs last month"
          icon={<DollarSign className="w-5 h-5 text-green-600" />}
          iconBg="bg-green-100"
        />
        <StatCard
          title="Wallet Balance"
          value={`GHS ${(metrics.walletBalance ?? 0).toFixed(2)}`}
          icon={<TrendingUp className="w-5 h-5 text-purple-600" />}
          iconBg="bg-purple-100"
        />
        <StatCard
          title="Escrow Held"
          value={`GHS ${(metrics.escrowHeld ?? 0).toFixed(2)}`}
          icon={<Shield className="w-5 h-5 text-yellow-600" />}
          iconBg="bg-yellow-100"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Revenue chart */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-semibold text-slate-900">Revenue (Last 30 Days)</h2>
            <Link href="/seller/analytics" className="text-sm text-green-600 hover:underline flex items-center gap-1">
              Full analytics <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.revenueByDay ?? []}>
                <defs>
                  <linearGradient id="revenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="createdAt" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}`} />
                <Tooltip formatter={(v: any) => [`GHS ${v}`, "Revenue"]} />
                <Area type="monotone" dataKey="_sum.total" stroke="#16A34A" strokeWidth={2} fill="url(#revenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {(data?.revenueByDay ?? []).length === 0 && (
            <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
              No revenue data yet. Start selling to see your chart!
            </div>
          )}
        </div>

        {/* Quick stats */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-semibold text-slate-900 mb-4">Products</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Total products</span>
                <span className="font-medium">{metrics.totalProducts ?? 0}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Active</span>
                <span className="font-medium text-green-600">{metrics.activeProducts ?? 0}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Pending orders</span>
                <span className="font-medium text-yellow-600">{metrics.pendingOrders ?? 0}</span>
              </div>
            </div>
            <Link href="/seller/products" className="btn-outline btn-sm mt-4 w-full">
              Manage Products
            </Link>
          </div>

          <div className="card">
            <h3 className="font-semibold text-slate-900 mb-4">Payout Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Available</span>
                <span className="font-semibold text-green-700">GHS {(metrics.walletBalance ?? 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">In escrow</span>
                <span className="font-medium text-yellow-600">GHS {(metrics.escrowHeld ?? 0).toFixed(2)}</span>
              </div>
            </div>
            <Link href="/seller/wallet" className="btn-primary btn-sm mt-4 w-full">
              Withdraw Funds
            </Link>
          </div>
        </div>
      </div>

      {/* Recent orders */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-semibold text-slate-900">Recent Orders</h2>
          <Link href="/seller/orders" className="text-sm text-green-600 hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="empty-state py-10">
            <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">No orders yet. Share your store link to start selling!</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order: any) => (
                  <tr key={order.id}>
                    <td>
                      <Link href={`/seller/orders/${order.id}`} className="font-medium text-green-600 hover:underline">
                        #{order.orderNumber}
                      </Link>
                    </td>
                    <td className="text-slate-700">{order.customer.firstName} {order.customer.lastName}</td>
                    <td className="text-slate-500">{order.items.length} item{order.items.length > 1 ? "s" : ""}</td>
                    <td className="font-medium">GHS {Number(order.total).toFixed(2)}</td>
                    <td><StatusBadge status={order.status} /></td>
                    <td className="text-slate-500">{formatDate(order.createdAt, "relative")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
