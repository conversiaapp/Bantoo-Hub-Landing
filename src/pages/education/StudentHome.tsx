import { useState } from "react";
import { CalendarCheck, CheckCircle2, ChevronDown, Circle, ClipboardCheck, ExternalLink, Flag, ListChecks, Loader, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

import PaymentPanel from "@/components/PaymentPanel";
import { Alert, Badge, Button, Card, EmptyState, Modal, PageHeader, Spinner, Textarea } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useBusiness } from "@/context/BusinessContext";
import { useApi } from "@/hooks/useApi";
import api, { apiError } from "@/lib/api";
import { fmtDate, money } from "@/lib/format";
import { notify } from "@/lib/toast";
import type { Payment } from "@/lib/types";

type Milestone = { id: number; title: string; description: string | null; status: "in_progress" | "done" | null; notes: string | null; achieved_at: string | null };
type ExerciseResult = { submission: string | null; submitted_at: string | null; score: number | null; feedback: string | null; reviewed_at: string | null; status: "pending" | "submitted" | "reviewed" };
type Exercise = { id: number; title: string; instructions: string | null; resource_url: string | null; due_date: string | null; max_score: number; milestone: string | null; result: ExerciseResult | null };
type Invoice = { id: number; invoice_number: string; description: string; period: string | null; amount: number; due_date: string | null; status: "unpaid" | "awaiting_verification" | "paid" | "void"; paid_at: string | null; payments: Payment[] };
type Quiz = {
  id: number; title: string; questions: number; pass_score: number; time_limit_minutes: number | null; max_attempts: number | null;
  attempts: number; best_score: number | null; passed: boolean; last_attempt_id: number | null; last_at: string | null; in_progress: boolean; can_review: boolean;
};
type Overview = {
  enrollment: { id: number; business_id: number | null; enrollment_number: string; billing_type: string; billing_fee: number };
  course: { id: number; title: string; instructor_name: string | null; lessons_count?: number };
  class: { id: number; name: string; instructor_name: string | null } | null;
  milestones: Milestone[];
  exercises: Exercise[];
  quizzes: Quiz[];
  attendance: { counts: Record<"present" | "late" | "excused" | "absent" | "unmarked", number>; sessions: { id: number; title: string; starts_at: string; status: string | null; notes: string | null }[] };
  invoices: Invoice[];
  balance: number;
};

const ATTENDANCE: Record<string, { label: string; tone: "success" | "warn" | "info" | "danger" | "neutral" }> = {
  present: { label: "Hadir", tone: "success" }, late: { label: "Terlambat", tone: "warn" },
  excused: { label: "Izin", tone: "info" }, absent: { label: "Tidak hadir", tone: "danger" },
};
const INVOICE: Record<Invoice["status"], { label: string; tone: "success" | "warn" | "info" | "neutral" }> = {
  unpaid: { label: "Belum dibayar", tone: "warn" }, awaiting_verification: { label: "Sedang diverifikasi", tone: "info" },
  paid: { label: "Lunas", tone: "success" }, void: { label: "Batal", tone: "neutral" },
};

/** /account/belajar — the student's own page: milestones, exercises, attendance and tuition. */
export default function StudentHome() {
  const { data, loading, error, reload } = useApi<{ data: Overview[] }>("/me/education/overview");
  const items = data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Belajar saya" subtitle="Perkembangan belajar, latihan dari guru, kehadiran, dan tagihan les Anda." />
      {loading && !data ? <Spinner /> : error ? <Alert tone="danger">{error}</Alert> : items.length === 0 ? (
        <Card><EmptyState icon={<Flag size={22} />} title="Belum terdaftar di kelas" description="Halaman ini terisi setelah guru atau admin les mendaftarkan Anda ke kelas." /></Card>
      ) : items.map((item) => <CourseOverview key={item.enrollment.id} item={item} onChanged={reload} />)}
    </div>
  );
}

function CourseOverview({ item, onChanged }: { item: Overview; onChanged: () => void }) {
  const done = item.milestones.filter((m) => m.status === "done").length;
  const pct = item.milestones.length ? Math.round((done / item.milestones.length) * 100) : 0;
  const c = item.attendance.counts;
  const held = c.present + c.late + c.excused + c.absent;
  const attendPct = held ? Math.round(((c.present + c.late) / held) * 100) : 0;
  const current = item.milestones.find((m) => m.status !== "done");
  const teacher = item.class?.instructor_name ?? item.course.instructor_name;

  return (
    <section className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">{item.class?.name ?? "Kelas"}{teacher ? ` · ${teacher}` : ""}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-ink">{item.course.title}</h2>
          {(item.course.lessons_count ?? 0) > 0 && <Link to={`/learn/${item.course.id}`}><Button size="sm" variant="subtle">Buka materi ({item.course.lessons_count})</Button></Link>}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="flex items-center gap-2 text-xs text-faint"><Flag size={14} /> Milestone</p>
          <p className="mt-1 text-2xl font-bold text-ink">{done}/{item.milestones.length}</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-app"><div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} /></div>
          {current && <p className="mt-2 truncate text-xs text-body">Sekarang: {current.title}</p>}
        </Card>
        <Card>
          <p className="flex items-center gap-2 text-xs text-faint"><CalendarCheck size={14} /> Kehadiran</p>
          <p className="mt-1 text-2xl font-bold text-ink">{held ? `${attendPct}%` : "–"}</p>
          <p className="mt-1 text-xs text-body">{c.present + c.late} dari {held} pertemuan{c.excused ? ` · ${c.excused} izin` : ""}</p>
        </Card>
        <Card>
          <p className="flex items-center gap-2 text-xs text-faint"><Wallet size={14} /> Pembayaran</p>
          <p className={`mt-1 text-2xl font-bold ${item.balance ? "text-danger" : "text-success"}`}>{item.balance ? money(item.balance) : "Lunas"}</p>
          <p className="mt-1 text-xs text-body">{item.balance ? "Belum dibayar" : item.invoices.length ? "Tidak ada tunggakan" : "Belum ada tagihan"}</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Perjalanan belajar">
          {item.milestones.length === 0 ? <p className="text-sm text-faint">Guru belum menyusun milestone.</p> : (
            <ol className="relative space-y-4 border-l-2 border-line pl-6">
              {item.milestones.map((m) => (
                <li key={m.id} className="relative">
                  <span className="absolute -left-[33px] top-0 flex h-6 w-6 items-center justify-center rounded-full bg-white dark:bg-surface">
                    {m.status === "done" ? <CheckCircle2 size={22} className="text-success" /> : m.status === "in_progress" ? <Loader size={20} className="text-warn" /> : <Circle size={20} className="text-line-strong" />}
                  </span>
                  <p className={`text-sm font-semibold ${m.status === "done" ? "text-ink" : m.status ? "text-warn" : "text-body"}`}>{m.title}</p>
                  {m.description && <p className="text-xs text-faint">{m.description}</p>}
                  {m.status === "done" && m.achieved_at && <p className="text-xs text-success">Tercapai {fmtDate(m.achieved_at)}</p>}
                  {m.status === "in_progress" && <p className="text-xs text-warn">Sedang dipelajari</p>}
                  {m.notes && <p className="mt-1 rounded-md bg-app px-2 py-1 text-xs text-body">Catatan guru: {m.notes}</p>}
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title="Latihan soal & kuis dari guru">
          {item.exercises.length === 0 && item.quizzes.length === 0 ? <p className="text-sm text-faint">Belum ada latihan.</p> : (
            <div className="space-y-2">
              {item.quizzes.map((q) => <QuizItem key={`q${q.id}`} quiz={q} />)}
              {item.exercises.map((x) => <ExerciseItem key={x.id} exercise={x} onChanged={onChanged} />)}
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Absensi">
          {item.attendance.sessions.length === 0 ? <p className="text-sm text-faint">Belum ada pertemuan.</p> : (
            <div className="max-h-80 divide-y divide-line overflow-y-auto">
              {item.attendance.sessions.map((s) => {
                const info = s.status ? ATTENDANCE[s.status] : null;
                return (
                  <div key={s.id} className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0">
                    <div><p className="font-medium text-ink">{s.title}</p><p className="text-xs text-faint">{fmtDate(s.starts_at, "long")}</p></div>
                    <Badge tone={info?.tone ?? "neutral"}>{info?.label ?? "Belum dicatat"}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
        <Invoices item={item} onChanged={onChanged} />
      </div>
    </section>
  );
}

/** An auto-graded quiz: best score, pass status, start/retry and review of the last attempt. */
function QuizItem({ quiz: q }: { quiz: Quiz }) {
  const exhausted = q.max_attempts !== null && q.attempts >= q.max_attempts;
  const score = q.best_score !== null ? Math.round(q.best_score) : null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm font-medium text-ink"><ListChecks size={15} className="shrink-0 text-brand" /> <span className="truncate">{q.title}</span></p>
        <p className="text-xs text-faint">
          Kuis · {q.questions} soal{q.time_limit_minutes ? ` · ${q.time_limit_minutes} menit` : ""} · lulus {q.pass_score}
          {q.attempts ? ` · ${q.attempts}× dikerjakan${q.last_at ? `, terakhir ${fmtDate(q.last_at)}` : ""}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {score !== null ? <Badge tone={q.passed ? "success" : "warn"}>Skor {score}{q.passed ? " · Lulus" : ""}</Badge> : <Badge>Belum dikerjakan</Badge>}
        {!exhausted && <Link to={`/quiz/${q.id}`}><Button size="sm" variant={q.attempts ? "secondary" : "primary"}>{q.in_progress ? "Lanjutkan" : q.attempts ? "Ulangi" : "Kerjakan"}</Button></Link>}
        {q.last_attempt_id && q.can_review && <Link to={`/quiz/attempts/${q.last_attempt_id}`} className="text-xs font-semibold text-brand">Pembahasan</Link>}
      </div>
    </div>
  );
}

function ExerciseItem({ exercise: x, onChanged }: { exercise: Exercise; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState(x.result?.submission ?? "");
  const [saving, setSaving] = useState(false);
  const overdue = x.due_date && !x.result?.submitted_at && new Date(x.due_date) < new Date(new Date().toDateString());

  async function submit() {
    setSaving(true);
    try {
      await api.post(`/me/education/exercises/${x.id}/submit`, { submission: answer });
      notify.success("Latihan dikumpulkan.");
      onChanged();
    } catch (err) {
      notify.error(apiError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-lg border border-line">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium text-ink"><ClipboardCheck size={15} className="shrink-0 text-brand" /> <span className="truncate">{x.title}</span></p>
          <p className={`text-xs ${overdue ? "text-danger" : "text-faint"}`}>{x.due_date ? `Tenggat ${fmtDate(x.due_date)}` : "Tanpa tenggat"}{x.milestone ? ` · ${x.milestone}` : ""}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {x.result?.status === "reviewed" ? <Badge tone="success">{x.result.score != null ? `Nilai ${x.result.score}/${x.max_score}` : "Sudah dinilai"}</Badge>
            : x.result?.status === "submitted" ? <Badge tone="info">Dikumpulkan</Badge> : <Badge tone={overdue ? "danger" : "neutral"}>Belum</Badge>}
          <ChevronDown size={16} className={`text-faint transition ${open ? "rotate-180" : ""}`} />
        </div>
      </button>
      {open && (
        <div className="space-y-3 border-t border-line px-3 py-3 text-sm">
          {x.instructions && <p className="whitespace-pre-line text-body">{x.instructions}</p>}
          {x.resource_url && <a href={x.resource_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand">Buka materi <ExternalLink size={13} /></a>}
          {x.result?.feedback && <Alert tone="success">Catatan guru: {x.result.feedback}</Alert>}
          <div className="space-y-2">
            <Textarea rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Tulis jawaban atau tempel link hasil karya (Google Drive, foto, video)…" maxLength={5000} />
            <Button size="sm" loading={saving} disabled={!answer.trim() || answer === x.result?.submission} onClick={() => void submit()}>{x.result?.submitted_at ? "Kirim ulang" : "Kumpulkan"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Invoices({ item, onChanged }: { item: Overview; onChanged: () => void }) {
  const { user } = useAuth();
  const { current } = useBusiness();
  const [paying, setPaying] = useState<Invoice | null>(null);

  return (
    <Card title="Tagihan les">
      {item.invoices.length === 0 ? <p className="text-sm text-faint">Belum ada tagihan.</p> : (
        <div className="divide-y divide-line">
          {item.invoices.map((inv) => {
            const info = INVOICE[inv.status];
            const rejected = inv.status === "unpaid" && inv.payments[0]?.status === "rejected";
            return (
              <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm first:pt-0">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{inv.description}</p>
                  <p className="text-xs text-faint">{inv.invoice_number}{inv.status === "paid" && inv.paid_at ? ` · dibayar ${fmtDate(inv.paid_at)}` : inv.due_date ? ` · jatuh tempo ${fmtDate(inv.due_date)}` : ""}</p>
                  {rejected && <p className="text-xs text-danger">Bukti sebelumnya ditolak: {inv.payments[0].rejection_reason}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-ink">{money(inv.amount)}</span>
                  <Badge tone={info.tone}>{info.label}</Badge>
                  {inv.status === "unpaid" && <Button size="sm" onClick={() => setPaying(inv)}>Bayar</Button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {paying && (
        <Modal open onClose={() => setPaying(null)} width="max-w-2xl" title={`Bayar ${paying.description}`} subtitle={paying.invoice_number}>
          <PaymentPanel
            amount={paying.amount}
            canPay
            payments={paying.payments}
            submitUrl={`/me/education/invoices/${paying.invoice_number}/payments`}
            defaultPayer={user?.name}
            businessId={item.enrollment.business_id ?? current?.business.id}
            onSubmitted={() => { setPaying(null); onChanged(); }}
          />
        </Modal>
      )}
    </Card>
  );
}
