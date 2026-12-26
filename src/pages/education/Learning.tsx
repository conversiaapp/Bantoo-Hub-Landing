import { useState } from "react";
import { BookOpen, CalendarDays, CheckCircle2, Circle, ExternalLink, GraduationCap, History, MapPin, PlayCircle, Video } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import PaymentPanel from "@/components/PaymentPanel";
import { Alert, Badge, Button, Card, DetailList, EmptyState, PageHeader, Spinner, StatusBadge } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import api, { apiError } from "@/lib/api";
import { fmtDate, money } from "@/lib/format";
import { notify } from "@/lib/toast";
import type { ClassSession, Course, Enrollment, Lesson } from "@/lib/types";
import { CourseCard } from "./Courses";

const ATTENDANCE_LABELS: Record<string, string> = { present: "Hadir", late: "Terlambat", absent: "Tidak hadir", excused: "Izin" };

function percentOf(enrollment: Enrollment) {
  const p = enrollment.course_progress ?? { completed_lessons: 0, total_lessons: 0 };
  return p.total_lessons ? Math.round((p.completed_lessons / p.total_lessons) * 100) : 0;
}

/** Account tab: every course the learner registered for, paid or not. */
export function MyCourses() {
  const { data, loading } = useApi<{ data: Enrollment[] }>("/me/education/courses");
  const rows = data?.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader title="Kursus saya" subtitle="Lanjutkan materi, cek pembayaran, dan buka kuis." actions={<Link to="/courses"><Button variant="subtle">Cari kursus</Button></Link>} />
      {loading && !data ? (
        <Spinner />
      ) : rows.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((row) => {
            const access = row.status === "active" || row.status === "completed";
            const percent = percentOf(row);
            return (
              <Card key={row.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink">{row.course.title}</p>
                    <p className="text-xs text-faint">{row.enrollment_number} · {row.class_group?.name ?? "Belajar mandiri"}</p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
                {access ? (
                  <>
                    <div className="mt-4 h-2 rounded-full bg-app"><div className="h-2 rounded-full bg-brand transition-all" style={{ width: `${percent}%` }} /></div>
                    <p className="mt-1.5 text-xs text-body">{row.course_progress?.completed_lessons ?? 0} dari {row.course_progress?.total_lessons ?? 0} materi selesai · {percent}%</p>
                    <Link to={`/learn/${row.course.id}`}><Button size="sm" className="mt-4">{row.status === "completed" ? "Buka kembali" : "Lanjutkan belajar"}</Button></Link>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-sm text-body">
                      {row.status === "pending" && `Menunggu pembayaran ${money(row.amount)}.`}
                      {row.status === "awaiting_verification" && "Bukti pembayaran sedang diverifikasi admin."}
                      {row.status === "refunded" && "Pendaftaran ini sudah direfund."}
                    </p>
                    <Link to={`/learning/${row.enrollment_number}`}><Button size="sm" variant="secondary" className="mt-3">Lihat detail</Button></Link>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <Card><EmptyState icon={<GraduationCap size={22} />} title="Belum ada kursus" description="Jelajahi katalog dan daftar kursus pertama Anda." action={<Link to="/courses"><Button>Lihat kursus</Button></Link>} /></Card>
      )}
    </div>
  );
}

export function SavedCourses() {
  const { data, loading } = useApi<{ data: Course[] }>("/me/education/bookmarks");
  return (
    <div className="space-y-5">
      <PageHeader title="Kursus tersimpan" subtitle="Kursus yang ingin Anda ikuti nanti." />
      {loading && !data ? <Spinner /> : data?.data.length ? (
        <div className="grid gap-4 md:grid-cols-2">{data.data.map((course) => <CourseCard key={course.id} course={course} />)}</div>
      ) : (
        <Card><EmptyState title="Belum ada kursus tersimpan" action={<Link to="/courses"><Button>Jelajahi kursus</Button></Link>} /></Card>
      )}
    </div>
  );
}

export function MySchedule() {
  const { data, loading } = useApi<{ data: ClassSession[] }>("/me/education/schedule");
  const now = Date.now();
  const sessions = data?.data ?? [];
  const upcoming = sessions.filter((s) => new Date(s.ends_at).getTime() >= now);
  const past = sessions.filter((s) => new Date(s.ends_at).getTime() < now).reverse();

  const row = (session: ClassSession) => (
    <Card key={session.id}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">{fmtDate(session.starts_at, "datetime")}</p>
          <p className="mt-1 font-semibold text-ink">{session.title}</p>
          <p className="text-sm text-body">{session.class_group?.course?.title} · {session.class_group?.name}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-faint"><MapPin size={12} /> {session.location ?? "Online"}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {session.attendance?.[0] && <Badge tone={session.attendance[0].status === "absent" ? "danger" : "success"}>{ATTENDANCE_LABELS[session.attendance[0].status] ?? session.attendance[0].status}</Badge>}
          {session.meeting_url && new Date(session.ends_at).getTime() >= now && (
            <a href={session.meeting_url} target="_blank" rel="noreferrer"><Button size="sm" icon={<Video size={14} />}>Gabung kelas</Button></a>
          )}
        </div>
      </div>
    </Card>
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Jadwal kelas" subtitle="Sesi kelas dari kursus yang Anda ikuti beserta catatan kehadiran." />
      {loading && !data ? <Spinner /> : sessions.length === 0 ? (
        <Card><EmptyState icon={<CalendarDays size={22} />} title="Belum ada jadwal" description="Jadwal muncul setelah Anda mendaftar ke kursus yang memiliki kelas terjadwal." /></Card>
      ) : (
        <>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-faint">Akan datang</h2>
          {upcoming.length ? upcoming.map(row) : <p className="text-sm text-body">Tidak ada sesi mendatang.</p>}
          {past.length > 0 && <h2 className="pt-2 text-sm font-semibold uppercase tracking-wide text-faint">Sudah berlangsung</h2>}
          {past.map(row)}
        </>
      )}
    </div>
  );
}

/** /learning/:number — enrollment status and the manual-transfer payment flow. */
export function EnrollmentPage() {
  const { number = "" } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi<{ data: Enrollment }>(`/me/education/enrollments/${encodeURIComponent(number)}`);
  const [cancelling, setCancelling] = useState(false);
  const enrollment = data?.data;

  if (loading && !enrollment) return <Spinner />;
  if (error || !enrollment) return <div className="mx-auto max-w-3xl px-4 py-16"><EmptyState title="Pendaftaran tidak ditemukan" description={error ?? undefined} /></div>;

  const cancel = async () => {
    if (!window.confirm("Batalkan pendaftaran kursus ini?")) return;
    setCancelling(true);
    try {
      await api.post(`/me/education/enrollments/${enrollment.enrollment_number}/cancel`);
      notify.info("Pendaftaran dibatalkan.");
      reload();
    } catch (err) {
      notify.error(err);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 md:px-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <Link to="/account/belajar" className="text-sm font-semibold text-brand">← Belajar saya</Link>
        <PageHeader title={enrollment.course.title} subtitle={`No. pendaftaran ${enrollment.enrollment_number}`} actions={<StatusBadge status={enrollment.status} />} />
        {enrollment.status === "awaiting_verification" && <Alert tone="info">Bukti pembayaran diterima. Admin akan memverifikasi; materi terbuka otomatis setelah disetujui.</Alert>}
        {(enrollment.status === "active" || enrollment.status === "completed") && (
          <Alert tone="success">Pembayaran terverifikasi. <Link className="font-semibold underline" to={`/learn/${enrollment.course.id}`}>Mulai belajar →</Link></Alert>
        )}
        {enrollment.status === "cancelled" && <Alert tone="warn">Pendaftaran dibatalkan. Anda bisa mendaftar ulang dari halaman kursus.</Alert>}
        <PaymentPanel
          amount={enrollment.amount}
          canPay={enrollment.status === "pending"}
          payments={enrollment.payments}
          submitUrl={`/me/education/enrollments/${enrollment.enrollment_number}/payments`}
          defaultPayer={user?.name}
          businessId={enrollment.business_id}
          onSubmitted={reload}
        />
      </div>
      <aside className="h-fit space-y-4 lg:mt-10">
        <Card title="Ringkasan">
          <DetailList items={[
            ["Kursus", <Link key="c" className="text-brand" to={`/courses/${enrollment.course.slug}`}>{enrollment.course.title}</Link>],
            ["Kelas", enrollment.class_group?.name ?? "Belajar mandiri"],
            ["Tanggal daftar", fmtDate(enrollment.enrolled_at, "datetime")],
            ["Biaya", money(enrollment.amount)],
          ]} />
        </Card>
        {enrollment.class_group?.sessions?.length ? (
          <Card title="Jadwal kelas" bodyClassName="divide-y divide-line">
            {enrollment.class_group.sessions.map((s) => (
              <div key={s.id} className="px-5 py-2.5 text-sm"><p className="font-medium text-ink">{s.title}</p><p className="text-xs text-faint">{fmtDate(s.starts_at, "datetime")}</p></div>
            ))}
          </Card>
        ) : null}
        {enrollment.status === "pending" && <Button variant="ghost" className="w-full" loading={cancelling} onClick={() => void cancel()}>Batalkan pendaftaran</Button>}
      </aside>
    </div>
  );
}

function VideoPlayer({ url }: { url: string }) {
  const youtube = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  if (youtube) {
    return <iframe className="aspect-video w-full rounded-xl" src={`https://www.youtube-nocookie.com/embed/${youtube[1]}`} title="Video materi" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen />;
  }
  return <video controls className="max-h-[480px] w-full rounded-xl bg-black" src={url} />;
}

/** /learn/:courseId — lessons, progress and the course's quizzes. */
export function CourseRoom() {
  const { courseId = "" } = useParams();
  const { data, loading, error, reload } = useApi<{ data: { course: Course; enrollment: Enrollment } }>(`/me/education/courses/${courseId}`);
  const [selected, setSelected] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  if (loading && !data) return <Spinner />;
  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState title="Kursus belum bisa dibuka" description={error ?? "Daftar dan selesaikan pembayaran terlebih dahulu."} action={<Link to="/account/belajar"><Button>Belajar saya</Button></Link>} />
      </div>
    );
  }

  const { course, enrollment } = data.data;
  const lessons = course.lessons ?? [];
  const lesson: Lesson | undefined = lessons.find((item) => item.id === selected) ?? lessons.find((item) => !item.progress?.[0]?.completed_at) ?? lessons[0];
  const done = lessons.filter((item) => item.progress?.[0]?.completed_at).length;
  const percent = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  const index = lesson ? lessons.indexOf(lesson) : -1;

  const setCompleted = async (target: Lesson, completed: boolean) => {
    setSaving(true);
    try {
      const { data: res } = await api.post<{ data: { enrollment_status: string } }>(`/me/education/lessons/${target.id}/progress`, { progress_seconds: target.duration_minutes * 60, completed });
      if (res.data.enrollment_status === "completed" && enrollment.status !== "completed") notify.success("Selamat! Semua materi kursus sudah selesai.");
      if (completed && lessons[index + 1]) setSelected(lessons[index + 1].id);
      reload();
    } catch (err) {
      notify.error(apiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <Link to="/account/belajar" className="text-sm font-semibold text-brand">← Belajar saya</Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">{course.title}</h1>
          <p className="text-sm text-body">{enrollment.class_group?.name ?? "Belajar mandiri"} · {course.instructor_name}</p>
        </div>
        <div className="w-full max-w-xs">
          <div className="flex justify-between text-xs text-body"><span>Progres</span><span className="font-semibold text-brand">{percent}%</span></div>
          <div className="mt-1 h-2 rounded-full bg-app"><div className="h-2 rounded-full bg-brand transition-all" style={{ width: `${percent}%` }} /></div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
        <Card title="Daftar materi" bodyClassName="p-2">
          {lessons.map((item, i) => {
            const isDone = Boolean(item.progress?.[0]?.completed_at);
            return (
              <button key={item.id} type="button" onClick={() => setSelected(item.id)} className={`flex w-full items-start gap-2.5 rounded-lg p-3 text-left text-sm transition ${lesson?.id === item.id ? "bg-brand/10 text-brand" : "text-body hover:bg-app"}`}>
                {isDone ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-success" /> : <Circle size={17} className="mt-0.5 shrink-0 text-faint" />}
                <span><span className="block font-medium">{i + 1}. {item.title}</span><span className="text-xs text-faint">{item.duration_minutes} menit</span></span>
              </button>
            );
          })}
        </Card>

        <div className="min-w-0 space-y-5">
          {lesson ? (
            <Card>
              <p className="text-xs font-semibold uppercase tracking-wide text-brand">Materi {index + 1} dari {lessons.length}</p>
              <h2 className="mt-1 text-xl font-bold text-ink">{lesson.title}</h2>
              {lesson.video_url && <div className="mt-4"><VideoPlayer url={lesson.video_url} /></div>}
              {lesson.description && <p className="mt-4 text-sm text-faint">{lesson.description}</p>}
              {lesson.content && <div className="mt-3 whitespace-pre-line leading-7 text-body">{lesson.content}</div>}
              {lesson.resource_url && (
                <a href={lesson.resource_url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-medium text-brand hover:border-brand">
                  <ExternalLink size={14} /> {lesson.resource_title ?? "Bacaan pendukung"}
                </a>
              )}
              <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
                {lesson.progress?.[0]?.completed_at ? (
                  <Button variant="secondary" loading={saving} onClick={() => void setCompleted(lesson, false)}>Tandai belum selesai</Button>
                ) : (
                  <Button loading={saving} icon={<CheckCircle2 size={16} />} onClick={() => void setCompleted(lesson, true)}>Tandai selesai{lessons[index + 1] ? " & lanjut" : ""}</Button>
                )}
                {lessons[index + 1] && <Button variant="ghost" onClick={() => setSelected(lessons[index + 1].id)}>Materi berikutnya →</Button>}
              </div>
            </Card>
          ) : (
            <Card><EmptyState icon={<BookOpen size={22} />} title="Materi belum tersedia" /></Card>
          )}

          <Card title="Kuis & latihan" bodyClassName="divide-y divide-line">
            {(course.quizzes ?? []).map((quiz) => {
              const best = (quiz.attempts ?? []).filter((a) => a.status !== "in_progress").reduce<number | null>((max, a) => (a.score_percent !== null && (max === null || Number(a.score_percent) > max) ? Number(a.score_percent) : max), null);
              const passed = (quiz.attempts ?? []).some((a) => a.passed);
              const used = (quiz.attempts ?? []).filter((a) => a.status !== "in_progress").length;
              return (
                <div key={quiz.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="font-semibold text-ink">{quiz.title}</p>
                    <p className="text-xs text-faint">
                      {quiz.question_count ?? quiz.questions_count ?? 0} soal · lulus {quiz.pass_score}%{quiz.time_limit_minutes ? ` · ${quiz.time_limit_minutes} menit` : ""}
                      {quiz.max_attempts ? ` · ${used}/${quiz.max_attempts} percobaan` : ` · ${used} percobaan`}
                      {best !== null && ` · skor terbaik ${best}%`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {passed && <Badge tone="success">Lulus</Badge>}
                    <Link to={`/quiz/${quiz.id}`}><Button size="sm" icon={<PlayCircle size={14} />}>Mulai</Button></Link>
                    {quiz.reveal_answers_after_submit && quiz.feedback_mode !== "none" && <Link to={`/quiz/${quiz.id}/study`}><Button size="sm" variant="secondary" icon={<BookOpen size={14} />}>Bank soal</Button></Link>}
                    {used > 0 && <Link to={`/quiz/${quiz.id}/history`}><Button size="sm" variant="ghost" icon={<History size={14} />}>Riwayat</Button></Link>}
                  </div>
                </div>
              );
            })}
            {!course.quizzes?.length && <p className="px-5 py-4 text-sm text-body">Belum ada kuis untuk kursus ini.</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
