import type { ReactNode } from "react";

import { statusLabel } from "@/lib/format";

const TONES = {
  neutral: "bg-app text-body",
  brand: "bg-brand/10 text-brand",
  success: "bg-success/10 text-success",
  warn: "bg-warn/10 text-warn",
  danger: "bg-danger/10 text-danger",
  info: "bg-info/10 text-info",
};

export type Tone = keyof typeof TONES;

export default function Badge({ tone = "neutral", className = "", children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${TONES[tone]} ${className}`}>{children}</span>;
}

export function statusTone(status: string | null | undefined): Tone {
  switch (String(status ?? "").toLowerCase()) {
    case "paid":
    case "accepted":
    case "confirmed":
    case "active":
    case "valid":
    case "published":
      return "success";
    case "pending":
      return "warn";
    case "awaiting_verification":
      return "info";
    case "cancelled":
    case "rejected":
    case "void":
    case "expired":
      return "danger";
    case "refunded":
    case "completed":
      return "brand";
    default:
      return "neutral";
  }
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={statusTone(status)}>{statusLabel(status)}</Badge>;
}
