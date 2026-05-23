import { PublicNavbar, CustomerBottomNav } from "@/components/layout/navbar";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <PublicNavbar />
      <main className="pb-20 md:pb-0">{children}</main>
      <CustomerBottomNav />
    </div>
  );
}
