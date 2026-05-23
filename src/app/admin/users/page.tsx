"use client";

import { useEffect, useState } from "react";
import { Users, Search, Shield, ShieldOff, Loader2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/components/ui/toaster";
import { formatDate } from "@/lib/utils/helpers";

const ROLE_TABS = ["ALL", "CUSTOMER", "SELLER", "LOGISTICS", "ADMIN"];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState("ALL");
  const [search, setSearch] = useState("");
  const [actingId, setActingId] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (role !== "ALL") params.set("role", role);
    if (search) params.set("q", search);
    const r = await fetch(`/api/admin/users?${params}`);
    const data = await r.json();
    setUsers(data.users ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, [role]);

  const toggleActive = async (userId: string, isActive: boolean) => {
    setActingId(userId);
    try {
      const r = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !isActive }),
      });
      if (!r.ok) { toast("Action failed", "error"); return; }
      toast(isActive ? "User suspended" : "User reactivated", "success");
      fetchUsers();
    } catch (_e) {
      toast("Failed", "error");
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="text-slate-500 text-sm">Manage platform users</p>
        </div>
      </div>

      <div className="flex gap-1 flex-wrap">
        {ROLE_TABS.map((t) => (
          <button key={t} onClick={() => setRole(t)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${role === t ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>
            {t.charAt(0) + t.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); fetchUsers(); }} className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" placeholder="Search by name or email..." />
        </div>
        <button type="submit" className="btn btn-outline">Search</button>
      </form>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Verified</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 && (
                  <tr><td colSpan={6} className="text-center py-12 text-slate-400">No users found</td></tr>
                )}
                {users.map((u: any) => (
                  <tr key={u.id}>
                    <td>
                      <div className="font-medium text-sm">{u.firstName} {u.lastName}</div>
                      <div className="text-xs text-slate-400">{u.email}</div>
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        u.role === "ADMIN" ? "bg-purple-100 text-purple-700" :
                        u.role === "SELLER" ? "bg-green-100 text-green-700" :
                        u.role === "LOGISTICS" ? "bg-blue-100 text-blue-700" :
                        "bg-slate-100 text-slate-700"
                      }`}>{u.role}</span>
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                        {u.isActive ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td>
                      <span className={`text-xs ${u.isEmailVerified ? "text-green-600" : "text-slate-400"}`}>
                        {u.isEmailVerified ? "✓ Verified" : "Unverified"}
                      </span>
                    </td>
                    <td className="text-sm text-slate-500">{formatDate(u.createdAt, "short")}</td>
                    <td>
                      <button
                        onClick={() => toggleActive(u.id, u.isActive)}
                        disabled={actingId === u.id || u.role === "ADMIN"}
                        className={`btn btn-sm ${u.isActive ? "btn-outline text-red-600 border-red-200" : "btn-outline text-green-600 border-green-200"} disabled:opacity-40`}
                      >
                        {actingId === u.id ? <Loader2 className="w-3 h-3 animate-spin" /> : u.isActive ? <ShieldOff className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                        {u.isActive ? "Suspend" : "Restore"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
