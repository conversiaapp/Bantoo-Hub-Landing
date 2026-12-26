import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";

// Same table look as bantoo-frontend/src/components/ui/Table.jsx.
export function TableCard({ title, actions, footer, className = "", children }: { title?: ReactNode; actions?: ReactNode; footer?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={`overflow-hidden rounded-lg border border-line bg-white dark:bg-surface ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          {typeof title === "string" ? <h3 className="text-sm font-semibold text-ink">{title}</h3> : title}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-max text-sm">{children}</table>
      </div>
      {footer && <div className="border-t border-line px-4 py-3">{footer}</div>}
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-line bg-app">
      <tr>{children}</tr>
    </thead>
  );
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-line">{children}</tbody>;
}

const ALIGN = { left: "text-left", center: "text-center", right: "text-right" };

export function Th({ align = "left", className = "", children, ...props }: ThHTMLAttributes<HTMLTableCellElement> & { align?: keyof typeof ALIGN }) {
  return (
    <th className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-faint ${ALIGN[align]} ${className}`} {...props}>
      {children}
    </th>
  );
}

export function Td({ align = "left", className = "", children, ...props }: TdHTMLAttributes<HTMLTableCellElement> & { align?: keyof typeof ALIGN }) {
  return (
    <td className={`px-4 py-3 text-body ${ALIGN[align]} ${className}`} {...props}>
      {children}
    </td>
  );
}

export function Tr({ className = "", children, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={`transition-colors hover:bg-app/70 ${className}`} {...props}>
      {children}
    </tr>
  );
}

export function EmptyRow({ colSpan, children = "Belum ada data." }: { colSpan: number; children?: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-5 py-10 text-center text-sm text-faint">
        {children}
      </td>
    </tr>
  );
}

export function SkeletonRows({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r}>
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className="px-4 py-4">
              <div className="skeleton h-3" style={{ width: `${55 + ((r * 7 + c * 13) % 40)}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
