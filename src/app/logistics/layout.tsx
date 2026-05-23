import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { redirect } from "next/navigation";
import { DashboardSidebar } from "@/components/layout/sidebar";
import { DashboardTopbar } from "@/components/layout/navbar";

export default async function LogisticsLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login?callbackUrl=/logistics");
  if (session.user.role !== "LOGISTICS") redirect("/");

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <DashboardSidebar role="logistics" />
      <div className="flex-1 flex flex-col ml-64 overflow-hidden">
        <DashboardTopbar />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
