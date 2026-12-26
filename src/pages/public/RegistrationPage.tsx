import { useState, type FormEvent } from "react";
import { ExternalLink, FileUp, Medal, MessageCircle } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import PaymentPanel from "@/components/PaymentPanel";
import { Alert, Badge, Button, Card, DetailList, EmptyState, Field, FileInput, Input, PageHeader, Spinner, StatusBadge, Textarea } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import api, { apiError, toFormData } from "@/lib/api";
import { countdown, fmtDate, money } from "@/lib/format";
import { notify } from "@/lib/toast";
import type { Registration } from "@/lib/types";
import { useCountdown } from "./OrderPage";

export default function RegistrationPage() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const email = params.get("email");
  const { data, loading, error, reload } = useApi<{ data: Registration }>(`/public/competition-registrations/${code}`, { email: email ?? undefined });
  const reg = data?.data;
  const left = useCountdown(reg?.status === "pending" ? reg.expires_at : null);

  if (loading && !reg) return <Spinner />;
  if (error || !reg)
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState title="Pendaftaran tidak ditemukan" description={error ?? undefined} action={<Link to="/lookup"><Button>Cek pendaftaran</Button></Link>} />
      </div>
    );

  const contactEmail = email ?? reg.contact_email;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader title={reg.team_name ?? reg.contact_name} subtitle={`${reg.competition?.name} · ${reg.code}`} crumbs={[{ label: "Kompetisi", href: "/competitions" }, { label: reg.code }]} actions={<StatusBadge status={reg.status} />} />

      {reg.status === "pending" && reg.expires_at && <Alert tone="warn">Selesaikan pembayaran dalam <b className="font-mono">{countdown(left)}</b> agar slot tidak dilepas.</Alert>}
      {reg.status === "awaiting_verification" && <Alert tone="info">Bukti pembayaran sedang diverifikasi admin.</Alert>}
      {reg.status === "confirmed" && (
        <Alert tone="success">
          Pendaftaran terkonfirmasi.{" "}
          {reg.competition?.group_link && (
            <a href={reg.competition.group_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold underline">
              <MessageCircle size={14} /> Gabung grup peserta
            </a>
          )}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {(reg.stage || reg.rank) && (
            <Card>
              <div className="flex items-center gap-4">
                <div className="rounded-full bg-warn/10 p-3 text-warn">
                  <Medal size={26} />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-faint">Progres</p>
                  <p className="text-lg font-bold text-ink">{reg.rank ?? reg.stage}</p>
                  {reg.rank && reg.stage && <p className="text-xs text-body">Babak: {reg.stage}</p>}
                </div>
              </div>
            </Card>
          )}
          {reg.can_submit && <SubmissionForm reg={reg} email={contactEmail} onDone={reload} />}
          {reg.submissions && reg.submissions.length > 0 && (
            <Card title="Karya terkirim" bodyClassName="divide-y divide-line">
              {reg.submissions.map((s) => (
                <div key={s.id} className="space-y-1 px-5 py-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-ink">{s.title}</p>
                    <Badge tone="brand">{s.round}</Badge>
                  </div>
                  {s.link_url && (
                    <a href={s.link_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand hover:underline">
                      <ExternalLink size={12} /> {s.link_url}
                    </a>
                  )}
                  {s.has_file && <p className="text-xs text-faint">File terunggah</p>}
                  {s.score !== null && (
                    <p className="text-xs text-body">
                      Nilai: <b className="text-ink">{s.score}</b> {s.feedback && `· ${s.feedback}`}
                    </p>
                  )}
                </div>
              ))}
            </Card>
          )}
          <PaymentPanel amount={reg.amount} canPay={reg.can_pay} payments={[...(reg.payments ?? [])].sort((a, b) => b.id - a.id)} submitUrl={`/public/competition-registrations/${reg.code}/payments`} email={contactEmail} defaultPayer={reg.contact_name} businessId={reg.business_id} onSubmitted={reload} />
        </div>
        <div className="space-y-4">
          <Card title="Data pendaftaran">
            <DetailList
              items={[
                ["Institusi", reg.institution],
                ["Kontak", reg.contact_name],
                ["Email", reg.contact_email],
                ["HP", reg.contact_phone],
                ["Biaya", `${money(reg.amount)}${reg.price_tier === "early" ? " (early bird)" : ""}`],
                ["Daftar", fmtDate(reg.created_at, "datetime")],
              ]}
            />
          </Card>
          <Card title="Anggota" bodyClassName="divide-y divide-line">
            {reg.members?.map((m) => (
              <div key={m.id} className="px-5 py-2.5 text-sm">
                <p className="font-medium text-ink">
                  {m.name} {m.is_leader && <Badge tone="brand">Ketua</Badge>}
                </p>
                <p className="text-xs text-faint">{[m.email, m.student_id].filter(Boolean).join(" · ")}</p>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}

function SubmissionForm({ reg, email, onDone }: { reg: Registration; email: string; onDone: () => void }) {
  const [form, setForm] = useState({ title: "", link_url: "", notes: "" });
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api.post(`/public/competition-registrations/${reg.code}/submissions`, toFormData({ ...form, link_url: form.link_url || undefined, file: file ?? undefined, email }));
      notify.success("Karya terkirim.");
      setForm({ title: "", link_url: "", notes: "" });
      setFile(null);
      onDone();
    } catch (error) {
      const info = apiError(error);
      setErrors({ ...info.fields, form: info.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={`Kirim karya — ${reg.competition?.current_round ?? "babak berjalan"}`}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Judul" required error={errors.title}>
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="Link (YouTube / Drive)" error={errors.link_url}>
          <Input value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} placeholder="https://" />
        </Field>
        <Field label="atau unggah file" error={errors.file} hint="PDF, DOC, PPT, ZIP, JPG, PNG, MP4">
          <FileInput file={file} onChange={setFile} />
        </Field>
        <Field label="Catatan">
          <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
        </Field>
        <Button type="submit" loading={saving} icon={<FileUp size={16} />}>
          Kirim karya
        </Button>
      </form>
    </Card>
  );
}
