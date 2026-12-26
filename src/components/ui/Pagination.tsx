import { ChevronLeft, ChevronRight } from "lucide-react";

import { num } from "@/lib/format";
import type { Paginated } from "@/lib/types";
import { IconButton } from "./Button";

export function pageInfo(page: Paginated<unknown> | null) {
  if (!page) return null;
  const meta = page.meta ?? page;
  return {
    current: meta.current_page ?? 1,
    last: meta.last_page ?? 1,
    total: meta.total ?? page.data.length,
    from: meta.from ?? null,
    to: meta.to ?? null,
  };
}

export default function Pagination({ page, onPage }: { page: Paginated<unknown> | null; onPage: (page: number) => void }) {
  const info = pageInfo(page);
  if (!info) return null;
  return (
    <div className="flex items-center justify-between gap-3 text-xs text-faint">
      <span>
        {info.from ? `${num(info.from)}–${num(info.to)} dari ${num(info.total)}` : `${num(info.total)} data`}
      </span>
      <div className="flex items-center gap-2">
        <IconButton size={32} disabled={info.current <= 1} onClick={() => onPage(info.current - 1)} aria-label="Sebelumnya">
          <ChevronLeft size={16} />
        </IconButton>
        <span className="min-w-16 text-center font-medium text-body">
          {info.current} / {info.last}
        </span>
        <IconButton size={32} disabled={info.current >= info.last} onClick={() => onPage(info.current + 1)} aria-label="Berikutnya">
          <ChevronRight size={16} />
        </IconButton>
      </div>
    </div>
  );
}
