import { BookOpen, CalendarCheck, ClipboardList, GraduationCap, History, MapPin, PlayCircle, Trophy } from "lucide-react";
import { Link } from "react-router-dom";

import { Badge, Button, Card, EmptyState, PageHeader, Spinner } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import { fmtDate } from "@/lib/format";
import type { ClassSession, QuizSummary } from "@/lib/types";

type MyQuiz = QuizSummary & { course: { id: number; title: string; slug: string } };

const ATTENDANCE: Record<string, { label: string; tone: "success" | "warn" | "info" | "danger" }> = {
  present: { label: "Hadir", tone: "success" },
  late: { label: "Terlambat", tone: "warn" },
  excused: { label: "Izin", tone: "info" },
  absent: { label: "Tidak hadir", tone: "danger" },
};

/** /account/quizzes — every quiz of the learner's active courses, with best score and pass status. */
export function MyQuizzes() {
  const { data, loading } = useApi<{ data: MyQuiz[] }>("/me/education/quizzes");
  const all = data?.data ?? [];
  const quizzes = all.filter((q) => !q.practice);
  const teaching = all.filter((q) => q.practice);
  const finishedOf = (q: MyQuiz) => (q.attempts ?? []).filter((a) => a.status !== "in_progress");
  const passedCount = quizzes.filter((q) => (q.attempts ?? []).some((a) => a.passed)).length;

  return (
    <div className="space-y-5">
      <PageHeader title="Kuis & ujian" subtitle="Kerjakan kuis dari kursus Anda, lihat nilai, dan pelajari pembahasannya." />
      {teaching.length > 0 && <TeachingQuizzes quizzes={teaching} />}
      {loading && !data ? <Spinner /> : quizzes.length === 0 ? (teaching.length > 0 ? null : (
        <Card><EmptyState icon={<ClipboardList size={22} />} title="Belum ada kuis" description="Kuis muncul setelah pendaftaran kursus Anda aktif dan pengajar menerbitkan kuis." action={<Link to="/account/courses"><Button variant="subtle">Kursus saya</Button></Link>} /></Card>
      )) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Card><p className="text-xs text-faint">Kuis tersedia</p><p className="mt-1 text-2xl font-bold text-ink">{quizzes.length}</p></Card>
            <Card><p className="text-xs text-faint">Sudah lulus</p><p className="mt-1 text-2xl font-bold text-success">{passedCount}</p></Card>
            <Card><p className="text-xs text-faint">Belum dikerjakan</p><p className="mt-1 text-2xl font-bold text-ink">{quizzes.filter((q) => finishedOf(q).length === 0).length}</p></Card>
          </div>
          {quizzes.map((quiz) => {
            const finished = finishedOf(quiz);
            const best = finished.reduce<number | null>((max, a) => (a.score_percent !== null && (max === null || Number(a.score_percent) > max) ? Number(a.score_percent) : max), null);
            const passed = finished.some((a) => a.passed);
            const inProgress = (quiz.attempts ?? []).some((a) => a.status === "in_progress");
            const exhausted = quiz.max_attempts !== null && finished.length >= quiz.max_attempts;
            return (
              <Card key={quiz.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand">{quiz.course.title}</p>
                    <p className="mt-1 font-semibold text-ink">{quiz.title}</p>
                    <p className="mt-1 text-xs text-body">
                      {quiz.question_count ?? quiz.questions_count ?? 0} soal · lulus {quiz.pass_score}%{quiz.time_limit_minutes ? ` · ${quiz.time_limit_minutes} menit` : ""}
                      {quiz.max_attempts ? ` · ${finished.length}/${quiz.max_attempts} percobaan` : ` · ${finished.length} percobaan`}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {passed ? <Badge tone="success"><Trophy size={12} className="mr-1 inline" />Lulus</Badge> : finished.length ? <Badge tone="warn">Belum lulus</Badge> : <Badge>Belum dikerjakan</Badge>}
                      {best !== null && <Badge tone="brand">Nilai terbaik {best}%</Badge>}
                      {inProgress && <Badge tone="info">Sedang dikerjakan</Badge>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!exhausted && <Link to={`/quiz/${quiz.id}`}><Button size="sm" icon={<PlayCircle size={14} />}>{inProgress ? "Lanjutkan" : finished.length ? "Ulangi" : "Mulai"}</Button></Link>}
                    {quiz.reveal_answers_after_submit && quiz.feedback_mode !== "none" && <Link to={`/quiz/${quiz.id}/study`}><Button size="sm" variant="secondary" icon={<BookOpen size={14} />}>Bank soal</Button></Link>}
                    {finished.length > 0 && <Link to={`/quiz/${quiz.id}/history`}><Button size="sm" variant="ghost" icon={<History size={14} />}>Riwayat & pembahasan</Button></Link>}
                  </div>
                </div>
              </Card>
            );
          })}
        </>
      )}
    </div>
  );
}

/** Quizzes of the courses the user teaches: practise your own questions, drafts included. */
function TeachingQuizzes({ quizzes }: { quizzes: MyQuiz[] }) {
  return (
    <Card>
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-brand/10 p-2 text-brand"><GraduationCap size={18} /></span>
        <div className="min-w-0">
          <p className="font-semibold text-ink">Latihan sebagai pengajar</p>
          <p className="text-sm text-body">Kerjakan soal buatan Anda sendiri. Hasilnya hanya untuk Anda dan tidak masuk ke nilai murid.</p>
        </div>
      </div>
      <ul className="mt-4 divide-y divide-line">
        {quizzes.map((quiz) => {
          const finished = (quiz.attempts ?? []).filter((a) => a.status !== "in_progress");
          const last = finished[0];
          return (
            <li key={quiz.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand">{quiz.course.title}</p>
                <p className="font-medium text-ink">{quiz.title} {quiz.status === "draft" && <Badge tone="warn">Draf</Badge>}</p>
                <p className="text-xs text-body">{quiz.questions_count ?? 0} soal · {finished.length} kali latihan{last?.score_percent != null ? ` · terakhir ${Number(last.score_percent)}%` : ""}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={`/quiz/${quiz.id}`}><Button size="sm" icon={<PlayCircle size={14} />}>Latihan</Button></Link>
                <Link to={`/quiz/${quiz.id}/study`}><Button size="sm" variant="secondary" icon={<BookOpen size={14} />}>Bank soal</Button></Link>
                {finished.length > 0 && <Link to={`/quiz/${quiz.id}/history`}><Button size="sm" variant="ghost" icon={<History size={14} />}>Riwayat</Button></Link>}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** /account/attendance — the learner's attendance record per course and per session. */
export function MyAttendance() {
  const { data, loading } = useApi<{ data: ClassSession[] }>("/me/education/schedule");
  const now = Date.now();
  const sessions = (data?.data ?? []).filter((s) => new Date(s.starts_at).getTime() <= now).reverse();

  const byCourse = new Map<string, { title: string; total: number; attended: number; marked: number }>();
  for (const s of sessions) {
    const title = s.class_group?.course?.title ?? "Kursus";
    const row = byCourse.get(title) ?? { title, total: 0, attended: 0, marked: 0 };
    const status = s.attendance?.[0]?.status;
    row.total += 1;
    if (status) row.marked += 1;
    if (status === "present" || status === "late") row.attended += 1;
    byCourse.set(title, row);
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Absensi" subtitle="Catatan kehadiran Anda di setiap sesi kelas yang sudah berlangsung." actions={<Link to="/account/schedule"><Button variant="subtle">Jadwal mendatang</Button></Link>} />
      {loading && !data ? <Spinner /> : sessions.length === 0 ? (
        <Card><EmptyState icon={<CalendarCheck size={22} />} title="Belum ada catatan kehadiran" description="Kehadiran muncul setelah sesi kelas Anda berlangsung dan dicatat pengajar." /></Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {[...byCourse.values()].map((c) => {
              const percent = c.total ? Math.round((c.attended / c.total) * 100) : 0;
              return (
                <Card key={c.title}>
                  <p className="text-sm font-semibold text-ink">{c.title}</p>
                  <div className="mt-3 flex items-end justify-between">
                    <p className="text-2xl font-bold text-ink">{percent}%</p>
                    <p className="text-xs text-faint">{c.attended}/{c.total} sesi hadir{c.total > c.marked ? ` · ${c.total - c.marked} belum dicatat` : ""}</p>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-app"><div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} /></div>
                </Card>
              );
            })}
          </div>
          <Card>
            <div className="divide-y divide-line">
              {sessions.map((s) => {
                const status = s.attendance?.[0]?.status;
                const info = status ? ATTENDANCE[status] : null;
                return (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand">{fmtDate(s.starts_at, "datetime")}</p>
                      <p className="font-medium text-ink">{s.title}</p>
                      <p className="flex items-center gap-1 text-xs text-faint">{s.class_group?.course?.title} · {s.class_group?.name} · <MapPin size={12} /> {s.location ?? "Online"}</p>
                    </div>
                    {info ? <Badge tone={info.tone}>{info.label}</Badge> : <Badge>Belum dicatat</Badge>}
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
