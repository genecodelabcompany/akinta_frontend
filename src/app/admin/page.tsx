"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users, ShoppingBag, DollarSign, Shield, AlertCircle, Package,
  TrendingUp, ArrowRight, Store, Clock, CheckCircle
} from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { formatDate } from "@/lib/utils/helpers";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const COLORS = ["#16A34A", "#0F172A", "#F59E0B", "#3B82F6", "#EF4444"];

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard").then((r) => r.json()).then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>;

  const m = data?.metrics ?? {};
  const orders = data?.recentOrders ?? [];
  const usersByRole = data?.usersByRole ?? [];
  const ordersByStatus = data?.ordersByStatus ?? [];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm">Platform overview and controls</p>
        </div>
      </div>

      {/* Alert cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        {m.pendingSellers > 0 && (
          <Link href="/admin/sellers?status=PENDING" className="card border-l-4 border-yellow-400 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-yellow-500" />
              <div>
                <p className="font-semibold text-slate-900">{m.pendingSellers} Pending Sellers</p>
                <p className="text-xs text-slate-500">Awaiting approval</p>
              </div>
            </div>
          </Link>
        )}
        {m.openDisputes > 0 && (
          <Link href="/admin/disputes" className="card border-l-4 border-red-400 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <div>
                <p className="font-semibold text-slate-900">{m.openDisputes} Open Disputes</p>
                <p className="text-xs text-slate-500">Needs resolution</p>
              </div>
            </div>
          </Link>
        )}
        {m.pendingWithdrawals > 0 && (
          <Link href="/admin/transactions?type=withdrawal" className="card border-l-4 border-blue-400 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <DollarSign className="w-5 h-5 text-blue-500" />
              <div>
                <p className="font-semibold text-slate-900">{m.pendingWithdrawals} Pending Payouts</p>
                <p className="text-xs text-slate-500">Awaiting processing</p>
              </div>
            </div>
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Users" value={m.totalUsers ?? 0} change={m.newUsers7d ?? 0} changeLabel="new this week" icon={<Users className="w-5 h-5 text-blue-600" />} iconBg="bg-blue-100" />
        <StatCard title="Gross Merch Value" value={`GHS ${((m.gmv ?? 0) / 1000).toFixed(1)}K`} icon={<ShoppingBag className="w-5 h-5 text-green-600" />} iconBg="bg-green-100" />
        <StatCard title="Platform Revenue" value={`GHS ${((m.platformRevenue ?? 0)).toFixed(0)}`} icon={<TrendingUp className="w-5 h-5 text-purple-600" />} iconBg="bg-purple-100" />
        <StatCard title="Escrow Held" value={`GHS ${((m.escrowHeld ?? 0)).toFixed(0)}`} icon={<Shield className="w-5 h-5 text-yellow-600" />} iconBg="bg-yellow-100" />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Sellers" value={m.totalSellers ?? 0} icon={<Store className="w-5 h-5 text-indigo-600" />} iconBg="bg-indigo-100" />
        <StatCard title="Total Orders" value={m.totalOrders ?? 0} icon={<Package className="w-5 h-5 text-orange-600" />} iconBg="bg-orange-100" />
        <StatCard title="Active Products" value={m.activeProducts ?? 0} icon={<CheckCircle className="w-5 h-5 text-green-600" />} iconBg="bg-green-100" />
        <StatCard title="Open Disputes" value={m.openDisputes ?? 0} icon={<AlertCircle className="w-5 h-5 text-red-600" />} iconBg="bg-red-100" />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-6">Orders by Status</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ordersByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="_count.id" fill="#16A34A" radius={4} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-6">Users by Role</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={usersByRole} dataKey="_count.id" nameKey="role" cx="50%" cy="50%" outerRadius={70} label={({ role, percent }) => `${role} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {usersByRole.map((_: any, index: number) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent orders */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-900">Recent Orders</h2>
          <Link href="/admin/orders" className="text-sm text-green-600 hover:underline flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
        </div>
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Store</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr><td colSpan={7} className="text-center text-slate-400 py-8">No orders yet</td></tr>
              ) : orders.map((order: any) => (
                <tr key={order.id}>
                  <td><Link href={`/admin/orders/${order.id}`} className="text-green-600 font-medium hover:underline">#{order.orderNumber}</Link></td>
                  <td>{order.customer.firstName} {order.customer.lastName}</td>
                  <td className="text-slate-500">{order.store?.name}</td>
                  <td className="font-medium">GHS {Number(order.total).toFixed(2)}</td>
                  <td><StatusBadge status={order.payment?.status ?? "PENDING"} /></td>
                  <td><StatusBadge status={order.status} /></td>
                  <td className="text-slate-400 text-xs">{formatDate(order.createdAt, "relative")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
