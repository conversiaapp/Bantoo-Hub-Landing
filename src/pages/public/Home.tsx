import { useState } from "react";
import { ArrowRight, CalendarDays, Search, Trophy } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import EventCard from "@/components/EventCard";
import { useSettings } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { fmtDate, rupiah } from "@/lib/format";
import type { Competition, Course, EventItem, Paginated } from "@/lib/types";
import { CourseCard } from "@/pages/education/Courses";

export default function Home() {
  const settings = useSettings();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const featured = useApi<Paginated<EventItem>>("/public/events", { featured: 1, per_page: 3 });
  const upcoming = useApi<Paginated<EventItem>>("/public/events", { per_page: 8 });
  const competitions = useApi<{ data: Competition[] }>("/public/competitions");
  const courses = useApi<Paginated<Course>>("/public/education/courses", { per_page: 3 });

  return (
    <>
      <section className="hub-hero text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 md:px-6 lg:grid-cols-[1.3fr_1fr] lg:gap-16 lg:py-16">
          <div>
            <h1 className="max-w-xl text-3xl font-bold leading-tight tracking-tight md:text-5xl">
              {settings.hero_title || "Temukan event & kompetisi berikutnya"}
            </h1>
            {settings.hero_subtitle && <p className="mt-4 max-w-lg text-white/95 md:text-lg">{settings.hero_subtitle}</p>}
            <form
              role="search"
              className="mt-7 flex max-w-xl items-center gap-2 rounded-lg bg-white p-1.5 pl-4 text-ink focus-within:ring-2 focus-within:ring-navy"
              onSubmit={(e) => {
                e.preventDefault();
                navigate(q.trim() ? "/events?q=" + encodeURIComponent(q.trim()) : "/events");
              }}
            >
              <Search size={18} className="shrink-0 text-faint" />
              <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari event" placeholder="Cari event" className="h-10 min-w-0 flex-1 text-sm outline-none" />
              <Button type="submit">Cari</Button>
            </form>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium underline underline-offset-4">
              <Link to="/lookup">Cek status pesanan</Link>
              <Link to="/certificates">Verifikasi sertifikat</Link>
            </div>
          </div>
          {!!featured.data?.data.length && (
            <div className="min-w-0 rounded-xl bg-white px-5 py-2 text-ink md:px-6">
              <h2 className="py-3 font-semibold">Event unggulan</h2>
              {featured.data.data.map((event) => (
                <Link key={event.id} to={`/events/${event.slug}`} className="group flex items-center gap-3 border-t border-line py-4">
                  <div className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-xs text-body"><CalendarDays size={14} />{fmtDate(event.starts_at, "datetime")}</span>
                    <p className="mt-1 font-semibold leading-snug group-hover:text-brand-hover">{event.title}</p>
                    <p className="mt-1 truncate text-sm text-body">{[event.is_online ? "Online" : event.city, event.price_from != null && rupiah(event.price_from)].filter(Boolean).join(" · ")}</p>
                  </div>
                  <ArrowRight size={18} className="text-brand-hover" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 md:px-6">
        <nav aria-label="Kategori" className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-brand-hover xl:hidden">
          <Link to="/events">Event</Link>
          <Link to="/competitions">Kompetisi</Link>
          <Link to="/courses">Kursus</Link>
        </nav>
        <section>
          <SectionTitle title="Event mendatang" to="/events" />
          {upcoming.loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-72" />
              ))}
            </div>
          ) : upcoming.error ? (
            <p role="alert">Event gagal dimuat. <button className="text-brand-hover underline" onClick={upcoming.reload}>Coba lagi</button></p>
          ) : !upcoming.data?.data.length ? (
            <p className="text-body">Belum ada event mendatang.</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {upcoming.data?.data.map((event) => <EventCard key={event.id} event={event} />)}
            </div>
          )}
        </section>

        {(competitions.data?.data.length ?? 0) > 0 && (
          <section>
            <SectionTitle title="Kompetisi dibuka" to="/competitions" />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {competitions.data?.data.slice(0, 4).map((c) => (
                <Link key={c.id} to={`/competitions/${c.slug}`} className="rounded-lg border border-line bg-white p-5 transition hover:border-brand dark:bg-surface">
                  <Trophy className="mb-3 text-brand" size={24} />
                  <p className="font-semibold text-ink">{c.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-body">{c.summary}</p>
                  <p className="mt-3 text-sm font-bold text-brand">
                    {rupiah(c.current_price)} {c.current_tier === "early" && <span className="text-xs font-medium text-warn">· Early bird</span>}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {(courses.data?.data.length ?? 0) > 0 && (
          <section>
            <SectionTitle title="Kursus pilihan" to="/courses" />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.data?.data.map((course) => <CourseCard key={course.id} course={course} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function SectionTitle({ title, to }: { title: string; to: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-2">
      <h2 className="text-xl font-bold text-ink md:text-2xl">{title}</h2>
      <Link to={to} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-hover hover:underline">
        Lihat semua <ArrowRight size={16} />
      </Link>
    </div>
  );
}
