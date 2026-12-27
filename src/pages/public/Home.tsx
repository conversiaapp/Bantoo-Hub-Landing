import { useState } from "react";
import {
  Award, ArrowRight, BookOpen, CalendarCheck, CalendarDays, ClipboardList, QrCode, Search, Ticket, Trophy, UserPlus,
  type LucideIcon,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import EventCard from "@/components/EventCard";
import { APP_DOWNLOADS, useSettings } from "@/components/layout/PublicLayout";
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
          {!featured.loading && !featured.data?.data.length && <HeroOffer />}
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
        <section aria-label="Kategori" className="grid gap-3 sm:grid-cols-3">
          {CATEGORIES.map((c) => (
            <Link key={c.to} to={c.to} className="group flex items-start gap-4 rounded-xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md dark:bg-surface">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-light text-brand"><c.icon size={24} /></span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 font-semibold text-ink">{c.title}<ArrowRight size={15} className="text-brand transition group-hover:translate-x-0.5" /></span>
                <span className="mt-1 block text-sm text-body">{c.text}</span>
              </span>
            </Link>
          ))}
        </section>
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
            <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white px-6 py-10 text-center dark:bg-surface">
              <span className="grid size-14 place-items-center rounded-2xl bg-brand-light text-brand"><CalendarDays size={28} /></span>
              <p className="mt-4 font-semibold text-ink">Event baru segera hadir</p>
              <p className="mt-1 max-w-md text-sm text-body">Sementara itu, lihat kompetisi dan kursus yang sedang dibuka, atau buat event Anda sendiri di Bantoo Hub.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link to="/courses"><Button variant="secondary">Lihat kursus</Button></Link>
                <Link to="/daftar-bisnis"><Button>Buat event</Button></Link>
              </div>
            </div>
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
        <section>
          <h2 className="text-xl font-bold text-ink md:text-2xl">Cara ikut</h2>
          <ol className="mt-5 grid gap-3 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="relative rounded-xl border border-line bg-white p-5 dark:bg-surface">
                <span className="absolute right-4 top-4 text-3xl font-black text-brand/15">{i + 1}</span>
                <step.icon size={24} className="text-brand" />
                <p className="mt-3 font-semibold text-ink">{step.title}</p>
                <p className="mt-1 text-sm text-body">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="overflow-hidden rounded-2xl bg-navy text-white">
          <div className="grid gap-8 p-6 md:p-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-white/60">Untuk penyelenggara</p>
              <h2 className="mt-2 text-2xl font-bold leading-tight md:text-3xl">Kelola event, kompetisi, dan kelas dalam satu tempat</h2>
              <p className="mt-3 text-white/75">Untuk komunitas, EO, sekolah, lembaga kursus, dan guru les privat. Daftar gratis, mulai dalam beberapa menit.</p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link to="/daftar-bisnis"><Button>Daftarkan bisnis</Button></Link>
              </div>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {FEATURES.map((f) => (
                <li key={f.title} className="rounded-xl bg-white/10 p-4">
                  <f.icon size={20} className="text-white" />
                  <p className="mt-2 text-sm font-semibold">{f.title}</p>
                  <p className="mt-0.5 text-xs text-white/70">{f.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-brand-light p-6 md:flex-row md:items-center md:p-8 dark:bg-surface">
          <div>
            <h2 className="text-lg font-bold text-ink md:text-xl">Bawa Bantoo Hub ke mana saja</h2>
            <p className="mt-1 text-sm text-body">Aplikasi untuk penyelenggara dan pengajar: jadwal, absensi, kuis, dan check-in langsung dari HP atau PC.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {APP_DOWNLOADS.map(({ href, label, icon: Icon }) => (
              <a key={label} href={href} className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover">
                <Icon size={16} aria-hidden="true" /> {label}
              </a>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

const CATEGORIES: { to: string; title: string; text: string; icon: LucideIcon }[] = [
  { to: "/events", title: "Event", text: "Seminar, workshop, konser, dan meetup. Beli tiket online, masuk dengan QR.", icon: Ticket },
  { to: "/competitions", title: "Kompetisi", text: "Lomba dan turnamen: daftar tim, bayar, dan pantau statusnya.", icon: Trophy },
  { to: "/courses", title: "Kursus", text: "Kelas dan les privat dengan jadwal, materi, kuis, dan sertifikat.", icon: BookOpen },
];

const STEPS: { title: string; text: string; icon: LucideIcon }[] = [
  { title: "Pilih", text: "Temukan event, kompetisi, atau kursus yang cocok.", icon: Search },
  { title: "Daftar & bayar", text: "Isi data, bayar online, dan langsung dapat konfirmasi.", icon: UserPlus },
  { title: "Ikuti", text: "Tunjukkan QR saat datang, atau mulai belajar dari akun Anda.", icon: QrCode },
];

const FEATURES: { title: string; text: string; icon: LucideIcon }[] = [
  { title: "Tiket & check-in QR", text: "Jual tiket, kode voucher, scan di pintu masuk.", icon: Ticket },
  { title: "Pendaftaran kompetisi", text: "Formulir, harga early bird, dan rekap peserta.", icon: Trophy },
  { title: "Jadwal & absensi kelas", text: "Pertemuan rutin, pindah jadwal per murid.", icon: CalendarCheck },
  { title: "Kuis & sertifikat", text: "Bank soal, latihan, dan sertifikat digital.", icon: Award },
];

/** Hero card shown while there are no featured events yet. */
function HeroOffer() {
  return (
    <div className="min-w-0 rounded-xl bg-white p-5 text-ink md:p-6">
      <h2 className="font-semibold">Di Bantoo Hub</h2>
      <ul className="mt-3 divide-y divide-line">
        {CATEGORIES.map((c) => (
          <li key={c.to}>
            <Link to={c.to} className="group flex items-center gap-3 py-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-light text-brand"><c.icon size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold group-hover:text-brand-hover">{c.title}</span>
                <span className="block truncate text-sm text-body">{c.text}</span>
              </span>
              <ArrowRight size={18} className="shrink-0 text-brand-hover" />
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/daftar-bisnis" className="mt-2 flex items-center gap-2 rounded-lg bg-app px-3 py-2.5 text-sm font-medium text-body hover:text-brand-hover">
        <ClipboardList size={16} className="text-brand" /> Penyelenggara? Daftarkan bisnis Anda
      </Link>
    </div>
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
