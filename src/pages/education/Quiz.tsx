import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Clock, RotateCcw, Search, XCircle } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Alert, Badge, Button, Card, Checkbox, EmptyState, Input, Select, Spinner } from "@/components/ui";
import { useApi, useDebounced } from "@/hooks/useApi";
import api, { apiError } from "@/lib/api";
import { countdown, fmtDate } from "@/lib/format";
import { notify } from "@/lib/toast";
import type { AttemptQuestion, QuestionAsset, QuizAnswer, QuizAttempt } from "@/lib/types";

const labels: Record<string, string> = {
  single: "Pilihan ganda", multiple: "Pilih beberapa", matching: "Menjodohkan", boolean: "Benar atau salah",
  short: "Isian singkat", flashcard: "Kartu belajar", ordering: "Urutkan",
};
const written = (type: string) => type === "short" || type === "flashcard";

type Answers = Record<number, QuizAnswer>;

/** Renders `**bold**` from the question bank and keeps paragraphs / log lines. */
function RichText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {text.split(/\n{2,}/).map((block, i) => (
        <p key={i} className="whitespace-pre-line">
          {block.split(/(\*\*[^*]+\*\*)/g).map((part, j) => (part.startsWith("**") && part.endsWith("**") ? <strong key={j} className="text-ink">{part.slice(2, -2)}</strong> : part))}
        </p>
      ))}
    </div>
  );
}

/** Every picture of a question (an imported bank can have several), or the single asset. */
function Pictures({ item, small }: { item: { asset_url: string | null; asset_caption: string | null; assets?: QuestionAsset[] }; small?: boolean }) {
  const list = item.assets?.length ? item.assets : item.asset_url ? [{ url: item.asset_url, caption: item.asset_caption }] : [];
  if (!list.length) return null;
  return (
    <div className={`mt-4 grid gap-3 ${list.length > 1 ? "sm:grid-cols-2" : ""}`}>
      {list.map((a) => (
        <figure key={a.url}>
          <a href={a.url} target="_blank" rel="noreferrer"><img src={a.url} alt={a.caption ?? ""} className={`${small ? "max-h-72" : "max-h-96"} rounded-lg border border-line object-contain`} /></a>
          {a.caption && <figcaption className="mt-1 text-xs text-faint">{a.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

function PracticeNote({ draft }: { draft: boolean }) {
  return (
    <div className="mb-4 rounded-lg border border-brand/20 bg-brand/5 p-3 text-sm text-body">
      <span className="font-semibold text-brand">Mode latihan pengajar.</span> Anda mengerjakan soal buatan sendiri; hasilnya hanya untuk Anda dan tidak masuk ke nilai murid.{draft ? " Kuis ini masih draf, murid belum bisa melihatnya." : ""}
    </div>
  );
}

function isAnswered(question: AttemptQuestion, answer: QuizAnswer | undefined) {
  if (!answer) return false;
  if (written(question.type)) return Boolean(answer.text?.trim());
  if (question.type === "ordering") return answer.selected?.length === question.presentation.options?.length;
  if (question.type === "matching") return (question.presentation.left ?? []).every((left) => Boolean(answer[left.id]));
  return (answer.selected?.length ?? 0) > 0;
}

function QuizShell({ children }: { quizId?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-6">
      <Link to="/account/belajar" className="text-sm font-semibold text-brand">← Belajar saya</Link>
      <div className="mt-3">{children}</div>
    </div>
  );
}

/** /quiz/:quizId — start (or resume) an attempt, answer, submit, see results. */
export function QuizRunner() {
  const { quizId = "" } = useParams();
  const navigate = useNavigate();
  const topics = useApi<{ data: string[]; study: boolean; practice?: boolean; quiz: { title: string; instructions: string | null; time_limit_minutes: number | null; max_attempts: number | null; status?: string } }>(`/me/education/quizzes/${quizId}/topics`);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<Record<number, { is_correct: boolean | null; explanation: string | null }>>({});
  const [remaining, setRemaining] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  const start = async () => {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post<{ data: QuizAttempt }>(`/me/education/quizzes/${quizId}/attempts`, { topics: selectedTopics });
      const restored: Answers = {};
      data.data.questions.forEach((q) => { if (q.answer) restored[q.attempt_question_id] = q.answer; });
      setAttempt(data.data);
      setAnswers(restored);
      setFeedback({});
      setIndex(Math.max(0, data.data.questions.findIndex((q) => !q.answer)));
      if (Object.keys(restored).length) notify.info("Melanjutkan percobaan yang belum selesai.");
    } catch (err) {
      setError(apiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const submit = useCallback(async (auto = false) => {
    if (!attempt || submitting.current) return;
    if (!auto && attempt.settings.require_all_answers && attempt.questions.some((q) => !isAnswered(q, answers[q.attempt_question_id]))) {
      setError("Jawab semua soal sebelum mengirim kuis.");
      return;
    }
    if (!auto && !window.confirm("Kirim jawaban sekarang?")) return;
    submitting.current = true;
    setBusy(true);
    try {
      const payload = Object.entries(answers).map(([id, answer]) => ({ attempt_question_id: Number(id), answer }));
      const { data } = await api.post<{ data: QuizAttempt }>(`/me/education/quiz-attempts/${attempt.id}/submit`, { answers: payload });
      navigate(`/quiz/attempts/${data.data.id}`, { replace: true });
    } catch (err) {
      setError(apiError(err).message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }, [attempt, answers, navigate]);

  // Countdown from the server deadline, so refreshing the page does not reset the timer.
  useEffect(() => {
    if (!attempt?.expires_at) return setRemaining(null);
    const deadline = new Date(attempt.expires_at).getTime();
    const tick = () => setRemaining(Math.max(0, Math.round((deadline - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [attempt?.expires_at]);

  useEffect(() => {
    if (remaining === 0 && attempt) {
      notify.info("Waktu habis — jawaban dikirim otomatis.");
      void submit(true);
    }
  }, [remaining, attempt, submit]);

  /** Saves the current answer server-side (resume support) and returns instant feedback when enabled. */
  const saveCurrent = async (question: AttemptQuestion) => {
    const answer = answers[question.attempt_question_id];
    if (!attempt || !answer || !isAnswered(question, answer)) return;
    try {
      const { data } = await api.put<{ data: { is_correct: boolean | null; explanation: string | null } }>(`/me/education/quiz-attempts/${attempt.id}/questions/${question.attempt_question_id}/answer`, { answer });
      if (data.data.is_correct !== null) setFeedback((current) => ({ ...current, [question.attempt_question_id]: data.data }));
    } catch (err) {
      setError(apiError(err).message);
      return false;
    }
  };

  if (!attempt) {
    if (topics.loading) return <QuizShell><Spinner /></QuizShell>;
    if (topics.error) return <QuizShell><Card>
      <h1 className="text-xl font-semibold text-ink">Kuis belum bisa dibuka</h1>
      <p className="my-4 text-sm text-body">{topics.status === 403 ? "Masuk dengan akun murid yang terdaftar dan pastikan akses kursus sudah aktif." : topics.status === 404 ? "Kuis belum terbit atau tautan sudah tidak berlaku." : topics.error}</p>
      <Button variant="secondary" onClick={() => void topics.reload()}>Coba lagi</Button>
    </Card></QuizShell>;
    const details = topics.data?.quiz;
    return (
      <QuizShell quizId={quizId}>
        <Card>
          {topics.data?.practice && <PracticeNote draft={details?.status === "draft"} />}
          <h1 className="text-2xl font-bold text-ink">{details?.title ?? "Mulai kuis"}</h1>
          {details?.instructions && <p className="mt-3 whitespace-pre-line text-sm text-ink">{details.instructions}</p>}
          <p className="mt-2 text-sm font-medium text-body">{details?.time_limit_minutes ? details.time_limit_minutes + " menit" : "Tanpa batas waktu"} · {details?.max_attempts ? "Maksimal " + details.max_attempts + " percobaan" : "Percobaan tak terbatas"}</p>
          <p className="mt-2 text-sm text-body">Soal dan pilihan jawaban dapat diacak. Jawaban tersimpan otomatis setiap pindah soal, jadi Anda bisa melanjutkan jika halaman tertutup.</p>
          {(topics.data?.data.length ?? 0) > 1 && (
            <fieldset className="mt-5">
              <legend className="text-sm font-semibold text-ink">Batasi topik (opsional)</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {topics.data!.data.map((topic) => (
                  <Checkbox key={topic} label={topic} checked={selectedTopics.includes(topic)} onChange={(e) => setSelectedTopics((cur) => (e.target.checked ? [...cur, topic] : cur.filter((t) => t !== topic)))} />
                ))}
              </div>
            </fieldset>
          )}
          {error && <div className="mt-4"><Alert tone="danger">{error}</Alert></div>}
          <div className="mt-6 flex flex-wrap gap-2">
            <Button loading={busy} onClick={() => void start()}>Mulai / lanjutkan</Button>
            {topics.data?.study && <Link to={`/quiz/${quizId}/study`}><Button variant="secondary">Pelajari bank soal</Button></Link>}
          </div>
        </Card>
      </QuizShell>
    );
  }

  const question = attempt.questions[index];
  const answer = answers[question.attempt_question_id] ?? {};
  const selected = answer.selected ?? [];
  const instant = attempt.settings.feedback_mode === "immediate" && attempt.settings.reveal_answers_after_submit;
  const shown = feedback[question.attempt_question_id];
  const locked = instant && Boolean(shown);
  const answeredCount = attempt.questions.filter((q) => isAnswered(q, answers[q.attempt_question_id])).length;

  const setAnswer = (next: QuizAnswer) => setAnswers((cur) => ({ ...cur, [question.attempt_question_id]: next }));
  const toggle = (id: string) => {
    if (locked) return;
    if (question.type === "single" || question.type === "boolean") setAnswer({ selected: [id] });
    else setAnswer({ selected: selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id] });
  };
  const go = async (to: number) => {
    if (to === index || busy) return;
    if (!attempt.settings.allow_back_navigation && (to !== index + 1 || (attempt.settings.require_all_answers && !isAnswered(question, answer)))) {
      setError("Jawab soal ini sebelum melanjutkan.");
      return;
    }
    setError("");
    setBusy(true);
    const saved = await saveCurrent(question);
    setBusy(false);
    if (saved !== false) setIndex(to);
  };

  return (
    <QuizShell quizId={quizId}>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">{attempt.is_practice && <Badge tone="brand">Latihan pengajar</Badge>}<p className="text-sm font-semibold text-brand">Soal {index + 1} dari {attempt.questions.length} · {answeredCount} terjawab</p></div>
          <div className="flex items-center gap-2">
            {question.topic && <Badge>{question.topic}</Badge>}
            {remaining !== null && <span className={`flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-sm font-bold ${remaining < 60 ? "bg-danger/10 text-danger" : "bg-warn/10 text-warn"}`}><Clock size={14} /> {countdown(remaining * 1000)}</span>}
          </div>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-app"><div className="h-1.5 rounded-full bg-brand" style={{ width: `${((index + 1) / attempt.questions.length) * 100}%` }} /></div>

        {question.context && <div className="mt-5 rounded-lg bg-app p-4 text-sm text-body"><RichText text={question.context} /></div>}
        <Pictures item={question} />
        <h1 className="mt-5 text-lg font-semibold text-ink">{question.prompt}</h1>
        {question.type === "multiple" && <p className="mt-1 text-xs text-faint">Pilih semua jawaban yang benar.</p>}

        {written(question.type) ? (
          <div className="mt-4">
            <Input aria-label="Jawaban Anda" maxLength={2000} disabled={locked} placeholder="Ketik jawaban singkat" value={answer.text ?? ""} onChange={e => setAnswer({ text: e.target.value })} />
            <p className="mt-2 text-xs text-body">Huruf besar dan kecil dianggap sama.</p>
          </div>
        ) : question.type === "ordering" ? (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-body">Pilih langkah dari awal sampai akhir. Klik lagi untuk membatalkan pilihan.</p>
            <ol className="list-inside list-decimal rounded-lg bg-app p-3 text-sm text-ink">
              {selected.map(id => <li key={id}>{question.presentation.options?.find(o => o.id === id)?.text}</li>)}
            </ol>
            {question.presentation.options?.map(o => <button type="button" key={o.id} disabled={locked}
              aria-pressed={selected.includes(o.id)} onClick={() => toggle(o.id)}
              className="block w-full rounded-lg border border-line px-4 py-3 text-left text-sm text-ink aria-pressed:border-brand aria-pressed:bg-brand-light">
              {selected.includes(o.id) ? (selected.indexOf(o.id) + 1) + ". " : ""}{o.text}
            </button>)}
          </div>
        ) : question.type !== "matching" ? (
          <div className="mt-4 space-y-2">
            {question.presentation.options?.map((option) => {
              const on = selected.includes(option.id);
              return (
                <button key={option.id} type="button" disabled={locked} onClick={() => toggle(option.id)} className={`flex w-full items-start gap-3 rounded-lg border p-3.5 text-left text-sm transition ${on ? "border-brand bg-brand/5 text-ink ring-2 ring-brand/15" : "border-line text-body hover:border-brand"} disabled:cursor-default`}>
                  <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border ${question.type !== "multiple" ? "rounded-full" : "rounded"} ${on ? "border-brand bg-brand" : "border-line-strong"}`}>{on && <span className="h-1.5 w-1.5 rounded-full bg-white" />}</span>
                  {option.text}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {question.presentation.left?.map((left) => (
              <div key={left.id} className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-2 sm:items-center">
                <span className="text-sm font-medium text-ink">{left.text}</span>
                <Select disabled={locked} value={(answer[left.id] as string | undefined) ?? ""} onChange={(e) => setAnswer({ ...answer, [left.id]: e.target.value })}>
                  <option value="">Pilih pasangan…</option>
                  {question.presentation.right?.map((right) => <option key={right.id} value={right.id}>{right.text}</option>)}
                </Select>
              </div>
            ))}
          </div>
        )}

        {shown && (
          <div className="mt-4">
            <Alert tone={shown.is_correct ? "success" : "warn"}>{shown.is_correct ? "Jawaban benar." : "Jawaban belum tepat."} {shown.explanation}</Alert>
          </div>
        )}
        {error && <div className="mt-4"><Alert tone="danger">{error}</Alert></div>}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          <Button variant="secondary" icon={<ChevronLeft size={16} />} disabled={index === 0 || !attempt.settings.allow_back_navigation} onClick={() => void go(index - 1)}>Sebelumnya</Button>
          <div className="flex gap-2">
            {instant && !shown && isAnswered(question, answers[question.attempt_question_id]) && <Button variant="subtle" onClick={() => void saveCurrent(question)}>Periksa jawaban</Button>}
            {index < attempt.questions.length - 1 ? (
              <Button onClick={() => void go(index + 1)}>Berikutnya <ChevronRight size={16} /></Button>
            ) : (
              <Button loading={busy} onClick={() => void submit()}>Kirim jawaban</Button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {attempt.questions.map((q, i) => (
            <button key={q.attempt_question_id} type="button" disabled={busy || (!attempt.settings.allow_back_navigation && i !== index + 1)} onClick={() => void go(i)}
              className={`h-8 w-8 rounded-md text-xs font-semibold ${i === index ? "bg-brand text-white" : isAnswered(q, answers[q.attempt_question_id]) ? "bg-brand/15 text-brand" : "bg-app text-body"} disabled:opacity-40`}>
              {i + 1}
            </button>
          ))}
        </div>
      </Card>
    </QuizShell>
  );
}

function CorrectAnswer({ question }: { question: AttemptQuestion }) {
  const key = question.correct_answer;
  if (Array.isArray(key)) {
    const labels = written(question.type) ? key : key.map((id) => question.presentation.options?.find((o) => o.id === id)?.text).filter(Boolean);
    return <p className="mt-2 text-sm text-success"><strong>Jawaban benar:</strong> {labels.join(" · ")}</p>;
  }
  if (key && typeof key === "object") {
    return (
      <div className="mt-2 space-y-0.5 text-sm text-success">
        <strong>Pasangan benar:</strong>
        {Object.entries(key).map(([l, r]) => <p key={l}>{question.presentation.left?.find((x) => x.id === l)?.text} → {question.presentation.right?.find((x) => x.id === r)?.text}</p>)}
      </div>
    );
  }
  return null;
}

function yourAnswer(question: AttemptQuestion) {
  const answer = question.answer;
  if (!answer) return "Tidak dijawab";
  if (written(question.type)) return answer.text || "Tidak dijawab";
  if (question.type === "matching") {
    return Object.entries(answer).map(([l, r]) => `${question.presentation.left?.find((x) => x.id === l)?.text} → ${question.presentation.right?.find((x) => x.id === r)?.text}`).join("; ");
  }
  return (answer.selected ?? []).map((id) => question.presentation.options?.find((o) => o.id === id)?.text).join(" · ") || "Tidak dijawab";
}

/** /quiz/attempts/:attemptId — score and review of a finished attempt. */
export function AttemptResult() {
  const { attemptId = "" } = useParams();
  const { data, loading, error } = useApi<{ data: QuizAttempt }>(`/me/education/quiz-attempts/${attemptId}`);
  const attempt = data?.data;
  if (loading && !attempt) return <Spinner />;
  if (error || !attempt) return <div className="mx-auto max-w-3xl px-4 py-16"><EmptyState title="Hasil tidak ditemukan" description={error ?? undefined} /></div>;

  const correct = attempt.questions.filter((q) => q.is_correct).length;

  return (
    <QuizShell quizId={String(attempt.quiz_id)}>
      <Card>
        <p className="text-sm font-semibold uppercase tracking-wide text-brand">Hasil kuis · percobaan {attempt.attempt_number}</p>
        <div className="mt-2 flex flex-wrap items-end gap-4">
          <p className={`text-5xl font-bold ${attempt.passed ? "text-success" : "text-brand"}`}>{Number(attempt.score_percent ?? 0)}%</p>
          <div className="pb-1.5">
            <Badge tone={attempt.passed ? "success" : "warn"}>{attempt.passed ? "Lulus" : "Belum lulus"}</Badge>
            <p className="mt-1 text-xs text-faint">Nilai lulus {attempt.settings.pass_score}% · {attempt.status === "timed_out" ? "waktu habis" : "dikirim"} {fmtDate(attempt.submitted_at, "datetime")}</p>
          </div>
        </div>
        {attempt.settings.feedback_mode !== "none" && <p className="mt-2 text-sm text-body">{correct} dari {attempt.questions.length} soal benar sepenuhnya.</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to={`/quiz/${attempt.quiz_id}`}><Button icon={<RotateCcw size={16} />}>Coba lagi</Button></Link>
          <Link to={`/quiz/${attempt.quiz_id}/history`}><Button variant="secondary">Riwayat percobaan</Button></Link>
        </div>
      </Card>

      {attempt.settings.feedback_mode !== "none" && (
        <div className="mt-5 space-y-3">
          {attempt.questions.map((q, i) => (
            <Card key={q.attempt_question_id}>
              <div className="flex items-start gap-3">
                {q.is_correct ? <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" /> : <XCircle size={20} className="mt-0.5 shrink-0 text-danger" />}
                <div className="min-w-0">
                  <p className="text-xs text-faint">Soal {i + 1}{q.topic ? ` · ${q.topic}` : ""} · {q.awarded_points ?? 0}/{q.points} poin</p>
                  <p className="mt-1 font-medium text-ink">{q.prompt}</p>
                  <p className="mt-2 text-sm text-body"><strong>Jawaban Anda:</strong> {yourAnswer(q)}</p>
                  <CorrectAnswer question={q} />
                  {q.explanation && <div className="mt-2 rounded-lg bg-app p-3 text-sm text-body"><RichText text={q.explanation} /></div>}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </QuizShell>
  );
}

type AttemptRow = Pick<QuizAttempt, "id" | "attempt_number" | "status" | "started_at" | "submitted_at" | "score_percent" | "passed">;

export function QuizHistory() {
  const { quizId = "" } = useParams();
  const { data, loading } = useApi<{ data: AttemptRow[] }>(`/me/education/quizzes/${quizId}/attempts`);
  return (
    <QuizShell quizId={quizId}>
      <h1 className="text-2xl font-bold text-ink">Riwayat percobaan</h1>
      {loading && !data ? <Spinner /> : data?.data.length ? (
        <Card className="mt-4" bodyClassName="divide-y divide-line">
          {data.data.map((row) => (
            <Link key={row.id} to={`/quiz/attempts/${row.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-app">
              <div>
                <p className="font-medium text-ink">Percobaan {row.attempt_number}</p>
                <p className="text-xs text-faint">{fmtDate(row.submitted_at, "datetime")}{row.status === "timed_out" && " · waktu habis"}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`font-bold ${row.passed ? "text-success" : "text-brand"}`}>{Number(row.score_percent ?? 0)}%</span>
                <Badge tone={row.passed ? "success" : "warn"}>{row.passed ? "Lulus" : "Belum"}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      ) : (
        <Card className="mt-4"><EmptyState title="Belum ada percobaan" action={<Link to={`/quiz/${quizId}`}><Button>Mulai kuis</Button></Link>} /></Card>
      )}
    </QuizShell>
  );
}

type StudyQuestion = {
  id: number; type: string; topic: string | null; prompt: string; context: string | null; explanation: string | null;
  asset_url: string | null; asset_caption: string | null; assets?: QuestionAsset[];
  options: { id: number; text: string; is_correct: boolean }[];
  matching_pairs: { left_text: string; right_text: string }[];
};

/** /quiz/:quizId/study — Okta-learning style "learn" mode: browse the bank with answers revealed. */
export function QuizStudy() {
  const { quizId = "" } = useParams();
  const [topic, setTopic] = useState("");
  const [q, setQ] = useState("");
  const search = useDebounced(q);
  const { data, loading, error } = useApi<{ data: { quiz: { title: string }; topics: string[]; questions: StudyQuestion[] } }>(`/me/education/quizzes/${quizId}/learn`, { topic: topic || undefined, q: search || undefined });
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  return (
    <QuizShell quizId={quizId}>
      <h1 className="text-2xl font-bold text-ink">Bank soal: {data?.data.quiz.title ?? "…"}</h1>
      <p className="mt-1 text-sm text-body">Pelajari soal beserta kunci dan pembahasannya sebelum mencoba kuis.</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari soal…" className="pl-9" />
        </div>
        <Select fullWidth={false} value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">Semua topik</option>
          {data?.data.topics.map((t) => <option key={t}>{t}</option>)}
        </Select>
      </div>
      {error && <div className="mt-4"><Alert tone="danger">{error}</Alert></div>}
      {loading && !data ? <Spinner /> : (
        <div className="mt-4 space-y-3">
          <p className="text-xs text-faint">{data?.data.questions.length ?? 0} soal</p>
          {data?.data.questions.map((item, i) => (
            <Card key={item.id}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase text-brand">{i + 1}. {item.topic}</span>
                <Badge>{labels[item.type]}</Badge>
              </div>
              {item.context && <div className="mt-2 rounded-lg bg-app p-3 text-sm text-body"><RichText text={item.context} /></div>}
              <Pictures item={item} small />
              <p className="mt-2 font-medium text-ink">{item.prompt}</p>
              <ul className="mt-2 space-y-1.5">
                {(!written(item.type) && item.type !== "ordering" || revealed[item.id]) && item.options.map((o) => (
                  <li key={o.id} className={`rounded-lg px-3 py-2 text-sm ${revealed[item.id] && o.is_correct ? "bg-success/10 font-medium text-success" : "bg-app text-body"}`}>{o.text}</li>
                ))}
                {item.matching_pairs.map((p, j) => (
                  <li key={j} className="rounded-lg bg-app px-3 py-2 text-sm text-body">{p.left_text}{revealed[item.id] && <span className="text-success"> → {p.right_text}</span>}</li>
                ))}
              </ul>
              {revealed[item.id] ? (
                <>
                  {item.explanation && <div className="mt-3 border-t border-line pt-3 text-sm text-body"><RichText text={item.explanation} /></div>}
                  <Button size="sm" variant="ghost" className="mt-3" onClick={() => setRevealed(cur => ({ ...cur, [item.id]: false }))}>Sembunyikan jawaban</Button>
                </>
              ) : (
                <Button size="sm" variant="subtle" className="mt-3" onClick={() => setRevealed((cur) => ({ ...cur, [item.id]: true }))}>{item.type === "flashcard" ? "Balik kartu" : "Tampilkan jawaban"}</Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </QuizShell>
  );
}
