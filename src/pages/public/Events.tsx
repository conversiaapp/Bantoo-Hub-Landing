import { CalendarX, Search } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import EventCard from "@/components/EventCard";
import { Checkbox, EmptyState, Input, PageHeader, Pagination } from "@/components/ui";
import { useApi, useDebounced } from "@/hooks/useApi";
import type { EventItem, Paginated } from "@/lib/types";

export default function Events() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const includePast = params.get("past") === "1";
  const page = Number(params.get("page") ?? 1);
  const debouncedQ = useDebounced(q);

  const categories = useApi<{ data: string[] }>("/public/events/categories").data?.data ?? [];
  const { data, loading } = useApi<Paginated<EventItem>>("/public/events", { q: debouncedQ || undefined, category: category || undefined, include_past: includePast ? 1 : undefined, page, per_page: 12 });

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (!("page" in patch)) next.delete("page");
    setParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader title="Event" subtitle="Seminar, workshop, konser, dan kompetisi yang bisa kamu ikuti." />
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <Input value={q} onChange={(e) => update({ q: e.target.value })} placeholder="Cari event…" className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          {["", ...categories].map((c) => (
            <button key={c || "all"} onClick={() => update({ category: c || null })} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${category === c ? "bg-brand text-white" : "bg-white text-body ring-1 ring-line hover:text-brand dark:bg-surface"}`}>
              {c || "Semua"}
            </button>
          ))}
        </div>
        <Checkbox label="Tampilkan event selesai" checked={includePast} onChange={(e) => update({ past: e.target.checked ? "1" : null })} className="ml-auto" />
      </div>

      {loading && !data ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton h-72" />
          ))}
        </div>
      ) : data?.data.length ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.data.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
          <Pagination page={data} onPage={(p) => update({ page: String(p) })} />
        </>
      ) : (
        <div className="rounded-lg border border-line bg-white dark:bg-surface">
          <EmptyState icon={<CalendarX size={22} />} title="Event tidak ditemukan" description="Coba kata kunci atau kategori lain." />
        </div>
      )}
    </div>
  );
}
