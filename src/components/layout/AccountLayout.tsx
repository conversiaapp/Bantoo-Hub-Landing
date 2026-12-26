import { ArrowLeftRight, BadgeCheck, Bookmark, Flag, CalendarCheck, CalendarDays, ClipboardList, GraduationCap, MonitorSmartphone, ReceiptText, Ticket, Trophy, User } from "lucide-react";
import { Link, Navigate, NavLink, Outlet } from "react-router-dom";

import { Badge, Spinner } from "@/components/ui";
import { useBusiness } from "@/context/BusinessContext";
import { TYPE_LABELS } from "@/lib/business";
import type { BusinessType } from "@/lib/types";
import { TYPE_HOME, TYPE_ICONS } from "@/pages/business/ChooseBusiness";

/** `types` limits a tab to businesses of that type (when one is selected). */
const TABS: { to: string; label: string; icon: typeof Ticket; types?: BusinessType[] }[] = [
  { to: "/account/tickets", label: "Tiket saya", icon: Ticket, types: ["event"] },
  { to: "/account/orders", label: "Pesanan", icon: ReceiptText, types: ["event"] },
  { to: "/account/competitions", label: "Kompetisi", icon: Trophy, types: ["competition"] },
  { to: "/account/belajar", label: "Belajar saya", icon: Flag, types: ["education"] },
  { to: "/account/courses", label: "Kursus saya", icon: GraduationCap, types: ["education"] },
  { to: "/account/quizzes", label: "Kuis & ujian", icon: ClipboardList, types: ["education"] },
  { to: "/account/schedule", label: "Jadwal kelas", icon: CalendarDays, types: ["education"] },
  { to: "/account/attendance", label: "Absensi", icon: CalendarCheck, types: ["education"] },
  { to: "/account/saved", label: "Kursus tersimpan", icon: Bookmark, types: ["education"] },
  { to: "/account/memberships", label: "Membership", icon: BadgeCheck },
  { to: "/account/profile", label: "Profil", icon: User },
  { to: "/account/sessions", label: "Sesi & perangkat", icon: MonitorSmartphone },
];

const STUDENT_TABS = ["/account/belajar", "/account/profile", "/account/sessions"];

/** /account → the picker when several penyelenggara, otherwise the main tab of the selected one. */
export function AccountHome() {
  const { status, memberships, current } = useBusiness();
  if (status !== "ready" && !current) return <Spinner />;
  if (!current && memberships.length > 1) return <Navigate to="/pilih-penyelenggara" replace />;
  return <Navigate to={current ? TYPE_HOME[current.business.type] : "/account/tickets"} replace />;
}

export default function AccountLayout() {
  const { memberships, current } = useBusiness();
  // Education students get one learning page (progress, attendance, payments, exercises) plus their account.
  const tabs = current?.business.type === "education"
    ? TABS.filter((tab) => STUDENT_TABS.includes(tab.to))
    : TABS.filter((tab) => !tab.types || !current || tab.types.includes(current.business.type));
  const Icon = current ? TYPE_ICONS[current.business.type] : null;

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 md:grid-cols-[240px_1fr] md:px-6">
      <aside className="h-fit space-y-2">
        {current && Icon && (
          <div className="rounded-lg border border-line bg-white p-3 dark:bg-surface">
            <p className="text-[10px] font-bold uppercase tracking-wider text-faint">Penyelenggara</p>
            <div className="mt-2 flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <Icon size={18} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-ink">{current.business.name}</span>
                <Badge tone="brand" className="mt-0.5">{TYPE_LABELS[current.business.type]}</Badge>
              </span>
            </div>
            {memberships.length > 1 && (
              <Link to="/pilih-penyelenggara" className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-line py-1.5 text-xs font-medium text-brand hover:border-brand">
                <ArrowLeftRight size={14} /> Ganti penyelenggara ({memberships.length})
              </Link>
            )}
          </div>
        )}
        <div className="rounded-lg border border-line bg-white p-2 dark:bg-surface">
          <nav className="flex gap-1 overflow-x-auto md:flex-col">
            {tabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors ${isActive ? "bg-brand text-white" : "text-body hover:bg-brand/10 hover:text-brand"}`
                }
              >
                <tab.icon size={18} />
                {tab.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>
      <div className="min-w-0">
        {/* Remount when the penyelenggara changes so lists reload for it. */}
        <Outlet key={current?.business.id ?? "all"} />
      </div>
    </div>
  );
}
