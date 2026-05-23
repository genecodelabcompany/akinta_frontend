import { HTMLAttributes } from "react";

type BadgeVariant = "green" | "navy" | "gold" | "red" | "gray" | "blue" | "purple";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = "gray", children, className = "", ...props }: BadgeProps) {
  const v = {
    green: "badge-green",
    navy: "badge-navy",
    gold: "badge-gold",
    red: "badge-red",
    gray: "badge-gray",
    blue: "badge-blue",
    purple: "badge-purple",
  }[variant];

  return (
    <span className={`badge ${v} ${className}`} {...props}>
      {children}
    </span>
  );
}

const STATUS_MAP: Record<string, BadgeVariant> = {
  PENDING: "gold",
  CONFIRMED: "blue",
  PROCESSING: "navy",
  SHIPPED: "purple",
  DELIVERED: "green",
  CANCELLED: "red",
  REFUNDED: "gray",
  DISPUTED: "red",
  ACTIVE: "green",
  INACTIVE: "gray",
  APPROVED: "green",
  REJECTED: "red",
  SUSPENDED: "red",
  HELD: "gold",
  RELEASED: "green",
  FROZEN: "navy",
  SUCCESS: "green",
  FAILED: "red",
};

export function StatusBadge({ status }: { status: string }) {
  const variant = STATUS_MAP[status.toUpperCase()] ?? "gray";
  const label = status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ");
  return <Badge variant={variant}>{label}</Badge>;
}
