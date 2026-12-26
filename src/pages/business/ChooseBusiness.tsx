import { BookOpen, Building2, CalendarDays, ChevronRight, Compass, Trophy, type LucideIcon } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { Badge, EmptyState, Spinner } from "@/components/ui";
import { isBackoffice, useAuth } from "@/context/AuthContext";
import { useBusiness } from "@/context/BusinessContext";
import { TYPE_LABELS } from "@/lib/business";
import type { BusinessMembership, BusinessType } from "@/lib/types";

export const TYPE_ICONS: Record<BusinessType, LucideIcon> = {
  event: CalendarDays,
  competition: Trophy,
  education: BookOpen,
};

/** Where the participant lands after login when they belong to more than one penyelenggara. */
export const TYPE_HOME: Record<BusinessType, string> = {
  event: "/account/tickets",
  competition: "/account/competitions",
  education: "/account/belajar",
};

/**
 * "Pilih penyelenggara": one account may be registered with several
 * businesses (e.g. classes at two course providers). The choice filters
 * everything under "Akun saya".
 */
export default function ChooseBusiness() {
  const { user } = useAuth();
  const { status, memberships, current, select } = useBusiness();
  const navigate = useNavigate();

  const open = (m: BusinessMembership) => {
    select(m.business.id);
    navigate(TYPE_HOME[m.business.type], { replace: true });
  };

  if (status !== "ready") return <Spinner label="Memuat penyelenggara…" />;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold text-ink">Pilih penyelenggara</h1>
      <p className="mt-1 text-sm text-body">
        Halo {user?.name?.split(" ")[0]}, akun Anda terdaftar di {memberships.length} penyelenggara. Pilih yang ingin dibuka — kursus, tiket, dan pendaftaran Anda ditampilkan per penyelenggara.
      </p>

      {memberships.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<Compass size={28} />}
            title="Belum terdaftar di penyelenggara mana pun"
            description="Beli tiket event, daftar kompetisi, atau ikuti kursus — penyelenggaranya akan muncul di sini. Penyelenggara juga bisa mendaftarkan Anda langsung ke kelasnya."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/courses" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white">Lihat kursus</Link>
                <Link to="/events" className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink">Lihat event</Link>
              </div>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-3">
          {memberships.map((m) => {
            const Icon = TYPE_ICONS[m.business.type];
            return (
              <button
                key={m.business.id}
                type="button"
                onClick={() => open(m)}
                className={`flex items-center gap-4 rounded-2xl border bg-white p-4 text-left transition hover:border-brand hover:shadow-sm dark:bg-surface ${current?.business.id === m.business.id ? "border-brand" : "border-line"}`}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand/10 text-brand">
                  {m.business.logo_url ? <img src={m.business.logo_url} alt="" className="h-full w-full object-cover" /> : <Icon size={22} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold text-ink">{m.business.name}</span>
                    <Badge tone="brand">{TYPE_LABELS[m.business.type]}</Badge>
                    {m.role !== "member" && <Badge tone="info">{m.role_label}</Badge>}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-faint">{m.business.tagline ?? m.business.city ?? ""}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-faint" />
              </button>
            );
          })}
        </div>
      )}

      {isBackoffice(user) && import.meta.env.VITE_HUB_DASHBOARD_URL && (
        <a href={import.meta.env.VITE_HUB_DASHBOARD_URL} className="mt-6 flex items-center gap-2 text-sm font-medium text-brand">
          <Building2 size={16} /> Anda juga mengelola bisnis — buka dashboard pengelola
        </a>
      )}
    </div>
  );
}
