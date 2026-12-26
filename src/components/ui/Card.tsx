import type { ReactNode } from "react";

export function Card({ title, actions, className = "", bodyClassName = "p-5", children }: { title?: ReactNode; actions?: ReactNode; className?: string; bodyClassName?: string; children: ReactNode }) {
  return (
    <section className={`rounded-lg border border-line bg-white dark:bg-surface ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          {typeof title === "string" ? <h3 className="text-sm font-semibold text-ink">{title}</h3> : title}
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** KPI tile — same anatomy as the `.stat-card` in index.css. */
export function StatCard({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="stat-card !p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-ink">{value}</p>
          {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
        </div>
        {icon && <div className="rounded-lg bg-brand/10 p-2.5 text-brand">{icon}</div>}
      </div>
    </div>
  );
}

export function DetailList({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {items.map(([label, value], i) => (
        <div key={i} className="flex items-start justify-between gap-4 py-2.5">
          <dt className="shrink-0 text-faint">{label}</dt>
          <dd className="min-w-0 text-right font-medium break-words text-ink">{value ?? "-"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Spinner({ label = "Memuat…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-faint">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      {label}
    </div>
  );
}

export function Alert({ tone = "info", children }: { tone?: "info" | "warn" | "danger" | "success"; children: ReactNode }) {
  const tones = {
    info: "border-info/20 bg-info/5 text-info",
    warn: "border-warn/20 bg-warn/5 text-warn",
    danger: "border-danger/20 bg-danger/5 text-danger",
    success: "border-success/20 bg-success/5 text-success",
  };
  return <div className={`rounded-lg border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
}
