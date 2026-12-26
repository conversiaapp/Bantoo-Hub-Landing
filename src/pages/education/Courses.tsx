import { useState } from "react";
import { Bookmark, BookmarkCheck, BookOpen, CalendarDays, Clock, GraduationCap, Lock, PlayCircle, Search, Users } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Alert, Badge, Button, Card, EmptyState, Input, Select, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useApi, useDebounced } from "@/hooks/useApi";
import api, { apiError } from "@/lib/api";
import { fmtDate, rupiah } from "@/lib/format";
import { notify } from "@/lib/toast";
import type { Course, Enrollment, Paginated } from "@/lib/types";

export const LEVEL_LABELS: Record<string, string> = {
  beginner: "Pemula",
  intermediate: "Menengah",
  advanced: "Lanjutan",
  all_levels: "Semua level",
};

export function CourseCard({ course }: { course: Course }) {
  return (
    <Link to={`/courses/${course.slug}`} className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white transition hover:border-brand dark:bg-surface">
      {course.thumbnail_url ? (
        <img src={course.thumbnail_url} alt="" className="h-40 w-full object-cover" />
      ) : (
        <div className="flex h-40 items-center justify-center bg-brand-light">
          <GraduationCap size={40} className="text-brand/60" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="brand">{LEVEL_LABELS[course.level] ?? course.level}</Badge>
          {course.is_featured && <Badge tone="warn">Unggulan</Badge>}
        </div>
        {course.business && <p className="mt-3 truncate text-xs font-medium text-brand">{course.business.name}</p>}
        <h3 className={`${course.business ? "mt-1" : "mt-3"} font-semibold text-ink group-hover:text-brand`}>{course.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-body">{course.summary}</p>
        <div className="mt-auto flex items-center justify-between pt-4 text-xs text-faint">
          <span className="flex items-center gap-1"><BookOpen size={13} /> {course.lessons_count ?? 0} materi</span>
          <span className="flex items-center gap-1"><Users size={13} /> {course.enrollments_count ?? 0} peserta</span>
          <span className="text-sm font-bold text-ink">{rupiah(course.price)}</span>
        </div>
      </div>
    </Link>
  );
}

export function Courses() {
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("");
  const [skill, setSkill] = useState("");
  const search = useDebounced(q);
  const skills = useApi<{ data: string[] }>("/public/education/skills").data?.data ?? [];
  const { data, loading, error } = useApi<Paginated<Course>>("/public/education/courses", {
    q: search || undefined,
    level: level || undefined,
    skill: skill || undefined,
    per_page: 24,
  });

  return (
    <div>
      <section className="hub-hero text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 md:px-6">
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight md:text-4xl">Kursus dan kelas</h1>
          <p className="mt-3 max-w-2xl text-white/80">Daftar kursus, ikuti sesi kelas, tandai progres materi, lalu ukur pemahaman lewat kuis dengan pembahasan.</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <Input aria-label="Cari kursus" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kursus atau topik…" className="pl-9" />
          </div>
          <Select fullWidth={false} value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">Semua level</option>
            {Object.entries(LEVEL_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select fullWidth={false} value={skill} onChange={(e) => setSkill(e.target.value)}>
            <option value="">Semua keahlian</option>
            {skills.map((item) => <option key={item}>{item}</option>)}
          </Select>
        </div>

        {error && <div className="mt-4"><Alert tone="danger">{error}</Alert></div>}
        {loading && !data ? (
          <Spinner label="Memuat kursus…" />
        ) : data?.data.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.data.map((course) => <CourseCard key={course.id} course={course} />)}
          </div>
        ) : (
          <Card className="mt-6"><EmptyState icon={<GraduationCap size={22} />} title="Belum ada kursus" description="Coba ubah pencarian atau filter." /></Card>
        )}
      </div>
    </div>
  );
}

export function CourseDetail() {
  const { slug = "" } = useParams();
  const { status } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error } = useApi<{ data: Course }>(`/public/education/courses/${encodeURIComponent(slug)}`);
  const authed = status === "authenticated";
  const mine = useApi<{ data: Enrollment[] }>(authed ? "/me/education/courses" : null);
  const bookmarks = useApi<{ data: Course[] }>(authed ? "/me/education/bookmarks" : null);
  const [classId, setClassId] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const course = data?.data;
  if (loading && !course) return <Spinner label="Memuat kursus…" />;
  if (error || !course) return <div className="mx-auto max-w-3xl px-4 py-16"><EmptyState title="Kursus tidak ditemukan" description={error ?? undefined} action={<Link to="/courses"><Button>Kembali ke katalog</Button></Link>} /></div>;

  const enrollment = mine.data?.data.find((row) => row.course.id === course.id && !["cancelled", "refunded"].includes(row.status));
  const bookmarked = Boolean(bookmarks.data?.data.some((item) => item.id === course.id));
  const loginFirst = () => navigate(`/login?redirect=${encodeURIComponent(`/courses/${slug}`)}`);

  const enroll = async () => {
    if (!authed) return loginFirst();
    setBusy(true);
    setFormError("");
    try {
      const { data: res } = await api.post<{ data: Enrollment }>(`/me/education/courses/${course.id}/enroll`, { class_id: classId ? Number(classId) : null });
      if (res.data.status === "pending") {
        notify.success("Pendaftaran dibuat. Selesaikan pembayaran untuk membuka materi.");
        navigate(`/learning/${res.data.enrollment_number}`);
      } else {
        notify.success("Berhasil mendaftar. Selamat belajar!");
        navigate(`/learn/${course.id}`);
      }
    } catch (err) {
      setFormError(apiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const toggleBookmark = async () => {
    if (!authed) return loginFirst();
    try {
      if (bookmarked) await api.delete(`/me/education/courses/${course.id}/bookmark`);
      else await api.post(`/me/education/courses/${course.id}/bookmark`);
      notify.info(bookmarked ? "Dihapus dari kursus tersimpan." : "Kursus disimpan.");
      bookmarks.reload();
    } catch (err) {
      notify.error(apiError(err).message);
    }
  };

  const classes = course.classes ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <Link to="/courses" className="text-sm font-semibold text-brand">← Semua kursus</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="brand">{LEVEL_LABELS[course.level] ?? course.level}</Badge>
            {(course.skills ?? []).map((item) => <Badge key={item}>{item}</Badge>)}
          </div>
          <h1 className="mt-3 text-3xl font-bold text-ink">{course.title}</h1>
          <p className="mt-2 text-body">{course.summary}</p>
          {course.description && <p className="mt-5 whitespace-pre-line text-sm leading-7 text-body">{course.description}</p>}

          <h2 className="mt-8 text-lg font-semibold text-ink">Materi kursus</h2>
          <Card className="mt-3" bodyClassName="divide-y divide-line">
            {(course.lessons ?? []).map((lesson, index) => (
              <div key={lesson.id} className="flex items-start justify-between gap-3 px-5 py-3.5 text-sm">
                <div className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-semibold text-brand">{index + 1}</span>
                  <div>
                    <p className="font-medium text-ink">{lesson.title}</p>
                    {lesson.is_preview && lesson.content && <p className="mt-1 text-xs text-body">{lesson.content}</p>}
                  </div>
                </div>
                <span className="flex shrink-0 items-center gap-1 text-xs text-faint">
                  {lesson.is_preview ? <><PlayCircle size={13} className="text-brand" /> Pratinjau</> : <><Lock size={12} /> {lesson.duration_minutes} mnt</>}
                </span>
              </div>
            ))}
            {!course.lessons?.length && <p className="px-5 py-4 text-sm text-body">Materi sedang disiapkan.</p>}
          </Card>

          <h2 className="mt-8 text-lg font-semibold text-ink">Jadwal kelas</h2>
          <div className="mt-3 space-y-3">
            {classes.map((group) => {
              const left = group.capacity === null ? null : Math.max(group.capacity - (group.active_enrollments_count ?? 0), 0);
              return (
                <Card key={group.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">{group.name}</p>
                      <p className="text-sm text-body">{group.instructor_name ?? "Pengajar"}{group.enrollment_closes_at && ` · daftar s.d. ${fmtDate(group.enrollment_closes_at)}`}</p>
                    </div>
                    <Badge tone={left === 0 ? "danger" : "success"}>{left === null ? "Kuota terbuka" : left === 0 ? "Penuh" : `${left} kursi tersisa`}</Badge>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {(group.sessions ?? []).map((session) => (
                      <li key={session.id} className="flex items-center gap-2 text-sm text-body">
                        <CalendarDays size={14} className="text-brand" /> {fmtDate(session.starts_at, "datetime")} — {session.title}
                        {session.location && <span className="text-faint">· {session.location}</span>}
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
            {!classes.length && <p className="text-sm text-body">Kursus mandiri — belajar kapan saja tanpa jadwal kelas.</p>}
          </div>
        </div>

        <aside className="h-fit space-y-4 lg:sticky lg:top-24">
          <Card>
            <p className="text-sm text-faint">Biaya kursus</p>
            <p className="text-3xl font-bold text-ink">{rupiah(course.price)}</p>
            <div className="mt-4 space-y-2 text-sm text-body">
              <p className="flex items-center gap-2"><GraduationCap size={15} className="text-brand" /> {course.instructor_name ?? "Tim Bantoo Edukasi"}</p>
              <p className="flex items-center gap-2"><BookOpen size={15} className="text-brand" /> {course.lessons_count ?? 0} materi</p>
              <p className="flex items-center gap-2"><Clock size={15} className="text-brand" /> {(course.lessons ?? []).reduce((sum, l) => sum + l.duration_minutes, 0)} menit total</p>
            </div>

            {enrollment ? (
              <div className="mt-5 space-y-2">
                {["active", "completed"].includes(enrollment.status) ? (
                  <Link to={`/learn/${course.id}`}><Button className="w-full">Lanjutkan belajar</Button></Link>
                ) : (
                  <Link to={`/learning/${enrollment.enrollment_number}`}>
                    <Button className="w-full">{enrollment.status === "pending" ? "Selesaikan pembayaran" : "Lihat status pembayaran"}</Button>
                  </Link>
                )}
                <p className="text-center text-xs text-faint">Anda sudah terdaftar ({enrollment.enrollment_number}).</p>
              </div>
            ) : (
              <>
                {classes.length > 0 && (
                  <label className="mt-5 block text-sm font-medium text-ink">
                    Pilih jadwal
                    <Select className="mt-1.5" value={classId} onChange={(e) => setClassId(e.target.value)}>
                      <option value="">Belajar mandiri (tanpa kelas)</option>
                      {classes.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
                    </Select>
                  </label>
                )}
                {formError && <div className="mt-3"><Alert tone="danger">{formError}</Alert></div>}
                {course.visibility === "invite" ? (
                  <div className="mt-4"><Alert tone="info">Kursus ini khusus peserta undangan. Hubungi {course.business?.name ?? "penyelenggara"} untuk didaftarkan.</Alert></div>
                ) : (
                  <Button className="mt-4 w-full" loading={busy} onClick={() => void enroll()}>
                    {course.price > 0 ? "Daftar & bayar" : "Daftar gratis"}
                  </Button>
                )}
              </>
            )}
            <Button variant="secondary" className="mt-2 w-full" icon={bookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />} onClick={() => void toggleBookmark()}>
              {bookmarked ? "Tersimpan" : "Simpan kursus"}
            </Button>
          </Card>
        </aside>
      </div>
    </div>
  );
}
