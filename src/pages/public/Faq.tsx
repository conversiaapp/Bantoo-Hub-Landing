import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";

import { Input, PageHeader, Spinner } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import type { Faq as FaqItem } from "@/lib/types";

export default function Faq() {
  const { data, loading } = useApi<{ data: FaqItem[] }>("/public/faqs");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(null);

  const groups = useMemo(() => {
    const term = q.toLowerCase();
    const items = (data?.data ?? []).filter((f) => !term || `${f.question} ${f.answer}`.toLowerCase().includes(term));
    return items.reduce<Record<string, FaqItem[]>>((acc, f) => ({ ...acc, [f.category]: [...(acc[f.category] ?? []), f] }), {});
  }, [data, q]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <PageHeader title="Pertanyaan umum" subtitle="Tidak menemukan jawaban? Hubungi kami lewat LINE official account." />
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari pertanyaan…" className="pl-9" />
      </div>
      {loading ? (
        <Spinner />
      ) : (
        Object.entries(groups).map(([category, items]) => (
          <section key={category} className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-faint">{category}</h2>
            {items.map((f) => (
              <div key={f.id} className="overflow-hidden rounded-lg border border-line bg-white dark:bg-surface">
                <button type="button" onClick={() => setOpen(open === f.id ? null : f.id)} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold text-ink">
                  {f.question}
                  <ChevronDown size={18} className={`shrink-0 text-faint transition ${open === f.id ? "rotate-180" : ""}`} />
                </button>
                {open === f.id && <p className="whitespace-pre-line px-5 pb-4 text-sm text-body">{f.answer}</p>}
              </div>
            ))}
          </section>
        ))
      )}
    </div>
  );
}
