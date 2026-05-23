import { ReactNode } from "react";
import { Package, Search, ShoppingCart, Users, Bell, Inbox } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon && (
        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4 text-slate-400">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
      {description && <p className="text-sm text-slate-500 max-w-sm mb-6">{description}</p>}
      {action}
    </div>
  );
}

export const emptyIcons = {
  products: <Package className="w-8 h-8" />,
  orders: <ShoppingCart className="w-8 h-8" />,
  users: <Users className="w-8 h-8" />,
  search: <Search className="w-8 h-8" />,
  notifications: <Bell className="w-8 h-8" />,
  inbox: <Inbox className="w-8 h-8" />,
};
