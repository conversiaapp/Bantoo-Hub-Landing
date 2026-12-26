import { useState, type FormEvent } from "react";
import { BookOpen, CalendarDays, Plus, Trash2, Trophy, Users } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Alert, Badge, Button, Card, EmptyState, Field, Input, PageHeader, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import api, { apiError } from "@/lib/api";
import { fmtDate, rupiah } from "@/lib/format";
import type { Competition, Registration } from "@/lib/types";

export function Competitions() {
  const { data, loading } = useApi<{ data: Competition[] }>("/public/competitions");

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader title="Kompetisi" subtitle="Daftarkan diri atau tim kamu, lalu pantau babak demi babak." />
      {loading ? (
        <Spinner />
      ) : data?.data.length ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {data.data.map((c) => (
            <Link key={c.id} to={`/competitions/${c.slug}`} className="flex flex-col rounded-lg border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand dark:bg-surface">
              <div className="mb-4 flex items-start justify-between gap-3">
                {c.logo_url ? <img src={c.logo_url} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div className="rounded-lg bg-brand/10 p-3 text-brand"><Trophy size={22} /></div>}
                {c.closed_reason ? <Badge tone="danger">Ditutup</Badge> : c.current_tier === "early" ? <Badge tone="warn">Early bird</Badge> : <Badge tone="success">Dibuka</Badge>}
              </div>
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">{c.event?.title}</p>
              {c.business && <p className="truncate text-xs font-medium text-brand">{c.business.name}</p>}
              <h3 className="text-lg font-semibold text-ink">{c.name}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-body">{c.summary}</p>
              <div className="mt-auto flex items-center justify-between pt-4 text-sm">
                <span className="flex items-center gap-1.5 text-body">
                  <Users size={14} /> {c.team_size_min === c.team_size_max ? `${c.team_size_max} orang` : `${c.team_size_min}–${c.team_size_max} orang`}
                </span>
                <span className="font-bold text-brand">{rupiah(c.current_price)}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Trophy size={22} />} title="Belum ada kompetisi" />
      )}
    </div>
  );
}

export function CompetitionDetail() {
  const { slug } = useParams();
  const { data, loading, error } = useApi<{ data: Competition }>(`/public/competitions/${slug}`);
  const c = data?.data;

  if (loading) return <Spinner />;
  if (error || !c) return <EmptyState title="Kompetisi tidak ditemukan" />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <PageHeader title={c.name} subtitle={c.summary} crumbs={[{ label: "Kompetisi", href: "/competitions" }, { label: c.category ?? c.name }]} />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_440px]">
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Biaya" value={rupiah(c.current_price)} hint={c.current_tier === "early" ? `Early bird s.d. ${fmtDate(c.early_until)}` : c.early_price ? `Early bird ${rupiah(c.early_price)} sudah berakhir` : undefined} />
            <Stat label="Anggota tim" value={c.team_size_min === c.team_size_max ? `${c.team_size_max} orang` : `${c.team_size_min}–${c.team_size_max} orang`} />
            <Stat label="Sisa kuota" value={c.remaining === null ? "Tidak terbatas" : String(c.remaining)} hint={c.registration_closes_at ? `Tutup ${fmtDate(c.registration_closes_at, "datetime")}` : undefined} />
          </div>
          {c.description && (
            <Card title="Deskripsi">
              <p className="whitespace-pre-line text-sm leading-relaxed text-body">{c.description}</p>
            </Card>
          )}
          {c.rules && (
            <Card title="Peraturan" actions={c.guidebook_url && <a href={c.guidebook_url} target="_blank" rel="noreferrer"><Button size="sm" variant="subtle" icon={<BookOpen size={14} />}>Guidebook</Button></a>}>
              <p className="whitespace-pre-line text-sm leading-relaxed text-body">{c.rules}</p>
            </Card>
          )}
          {c.schedules && c.schedules.length > 0 && (
            <Card title="Jadwal" bodyClassName="divide-y divide-line">
              {c.schedules.map((s) => (
                <div key={s.id} className="flex gap-4 px-5 py-3">
                  <CalendarDays size={18} className="mt-0.5 shrink-0 text-brand" />
                  <div>
                    <p className="font-medium text-ink">{s.title}</p>
                    <p className="text-xs text-body">
                      {fmtDate(s.starts_at, "long")} · {fmtDate(s.starts_at, "time")} {s.location && `· ${s.location}`}
                    </p>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
        <div>{c.closed_reason ? <Alert tone="warn">{c.closed_reason}</Alert> : <RegisterForm competition={c} />}</div>
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-line bg-white p-4 dark:bg-surface">
      <p className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</p>
      <p className="mt-1 text-lg font-bold text-ink">{value}</p>
      {hint && <p className="text-xs text-faint">{hint}</p>}
    </div>
  );
}

interface Member {
  name: string;
  email: string;
  phone: string;
  student_id: string;
}

function RegisterForm({ competition: c }: { competition: Competition }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const blank = (): Member => ({ name: "", email: "", phone: "", student_id: "" });
  const [form, setForm] = useState({ team_name: "", institution: user?.institution ?? "", contact_name: user?.name ?? "", contact_email: user?.email ?? "", contact_phone: user?.phone ?? "" });
  const [members, setMembers] = useState<Member[]>(() => Array.from({ length: c.team_size_min }, (_, i) => (i === 0 && user ? { ...blank(), name: user.name, email: user.email } : blank())));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const isTeam = c.team_size_max > 1;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const { data } = await api.post<{ data: Registration }>(`/public/competitions/${c.slug}/registrations`, { ...form, members });
      navigate(`/registrations/${data.data.code}?email=${encodeURIComponent(data.data.contact_email)}`);
    } catch (error) {
      const info = apiError(error);
      setErrors({ ...info.fields, form: info.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="sticky top-20 space-y-4">
      <Card title="Formulir pendaftaran">
        <div className="space-y-3">
          {isTeam && (
            <Field label="Nama tim" required error={errors.team_name}>
              <Input value={form.team_name} onChange={(e) => setForm({ ...form, team_name: e.target.value })} />
            </Field>
          )}
          <Field label="Institusi" required error={errors.institution}>
            <Input value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} placeholder="Sekolah / kampus" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Kontak (PIC)" required error={errors.contact_name}>
              <Input value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
            </Field>
            <Field label="No. HP / WA" required error={errors.contact_phone}>
              <Input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
            </Field>
          </div>
          <Field label="Email kontak" required error={errors.contact_email}>
            <Input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
          </Field>
        </div>
      </Card>
      <Card
        title={isTeam ? `Anggota (${members.length}/${c.team_size_max})` : "Peserta"}
        actions={
          members.length < c.team_size_max && (
            <Button size="sm" variant="subtle" icon={<Plus size={14} />} onClick={() => setMembers([...members, blank()])}>
              Anggota
            </Button>
          )
        }
      >
        <div className="space-y-4">
          {members.map((m, i) => (
            <div key={i} className="space-y-2 rounded-lg bg-app p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-faint">{i === 0 ? "Ketua / peserta" : `Anggota ${i + 1}`}</p>
                {members.length > c.team_size_min && (
                  <button type="button" onClick={() => setMembers(members.filter((_, j) => j !== i))} className="text-faint hover:text-danger">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              {(["name", "email", "phone", "student_id"] as const).map((key) => (
                <Input
                  key={key}
                  placeholder={{ name: "Nama lengkap *", email: "Email", phone: "No. HP", student_id: "NIM / NISN" }[key]}
                  value={m[key]}
                  onChange={(e) => setMembers(members.map((x, j) => (j === i ? { ...x, [key]: e.target.value } : x)))}
                />
              ))}
              {errors[`members.${i}.name`] && <p className="text-xs text-danger">{errors[`members.${i}.name`]}</p>}
            </div>
          ))}
          {errors.members && <p className="text-xs text-danger">{errors.members}</p>}
        </div>
      </Card>
      {errors.form && <Alert tone="danger">{errors.form}</Alert>}
      <Button type="submit" size="lg" className="w-full" loading={saving}>
        Daftar · {rupiah(c.current_price)}
      </Button>
    </form>
  );
}
