import { useState, type FormEvent } from "react";
import { BadgeCheck, Check } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import PaymentPanel from "@/components/PaymentPanel";
import QrCode from "@/components/QrCode";
import { Alert, Button, Card, DetailList, EmptyState, Field, Input, Modal, PageHeader, Spinner, StatusBadge } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import api, { apiError } from "@/lib/api";
import { fmtDate, money, rupiah } from "@/lib/format";
import type { Membership, MembershipPlan } from "@/lib/types";

export function MembershipPlans() {
  const { data, loading } = useApi<{ data: MembershipPlan[] }>("/public/membership-plans");
  const [plan, setPlan] = useState<MembershipPlan | null>(null);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 md:px-6">
      <PageHeader title="Membership" subtitle="Gabung jadi member untuk diskon event, kelas eksklusif, dan prioritas kursi." />
      {loading ? (
        <Spinner />
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {data?.data.map((p, i) => (
            <div key={p.id} className={`flex flex-col rounded-lg border bg-white p-6 dark:bg-surface ${i === 2 ? "border-brand ring-2 ring-brand/20" : "border-line"}`}>
              <p className="text-sm font-semibold uppercase tracking-wider text-brand">{p.name}</p>
              <p className="mt-2 text-3xl font-bold text-ink">{rupiah(p.price)}</p>
              <p className="text-xs text-faint">{p.duration_days} hari</p>
              <p className="mt-3 text-sm text-body">{p.description}</p>
              <ul className="my-5 space-y-2 text-sm">
                {(p.benefits ?? []).map((b) => (
                  <li key={b} className="flex gap-2 text-body">
                    <Check size={16} className="mt-0.5 shrink-0 text-success" /> {b}
                  </li>
                ))}
              </ul>
              <Button className="mt-auto w-full" variant={i === 2 ? "primary" : "secondary"} onClick={() => setPlan(p)}>
                Pilih {p.name}
              </Button>
            </div>
          ))}
        </div>
      )}
      {plan && <JoinModal plan={plan} onClose={() => setPlan(null)} />}
    </div>
  );
}

function JoinModal({ plan, onClose }: { plan: MembershipPlan; onClose: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "", institution: user?.institution ?? "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post<{ data: Membership }>("/public/memberships", { ...form, plan_id: plan.id });
      navigate(`/memberships/${data.data.membership_number}?email=${encodeURIComponent(data.data.email)}`);
    } catch (error) {
      const info = apiError(error);
      setErrors({ ...info.fields, form: info.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Daftar ${plan.name}`} subtitle={`${rupiah(plan.price)} · ${plan.duration_days} hari`}>
      <form onSubmit={submit} className="space-y-3">
        {(["name", "email", "phone", "institution"] as const).map((key) => (
          <Field key={key} label={{ name: "Nama", email: "Email", phone: "No. HP", institution: "Institusi" }[key]} required={key === "name" || key === "email"} error={errors[key]}>
            <Input type={key === "email" ? "email" : "text"} value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </Field>
        ))}
        {errors.form && <Alert tone="danger">{errors.form}</Alert>}
        <Button type="submit" className="w-full" loading={saving}>
          Lanjut ke pembayaran
        </Button>
      </form>
    </Modal>
  );
}

export function MembershipPage() {
  const { number } = useParams();
  const [params] = useSearchParams();
  const email = params.get("email");
  const { data, loading, error, reload } = useApi<{ data: Membership }>(`/public/memberships/${number}`, { email: email ?? undefined });
  const m = data?.data;

  if (loading && !m) return <Spinner />;
  if (error || !m)
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState title="Membership tidak ditemukan" description={error ?? undefined} action={<Link to="/lookup"><Button>Cek membership</Button></Link>} />
      </div>
    );

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader title={`Membership ${m.plan?.name ?? ""}`} subtitle={m.membership_number} crumbs={[{ label: "Membership", href: "/membership" }, { label: m.membership_number }]} actions={<StatusBadge status={m.status} />} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {m.status === "active" && <MemberCard m={m} />}
          {m.status === "awaiting_verification" && <Alert tone="info">Bukti pembayaran sedang diverifikasi admin.</Alert>}
          <PaymentPanel amount={m.amount} canPay={m.can_pay} payments={[...(m.payments ?? [])].sort((a, b) => b.id - a.id)} submitUrl={`/public/memberships/${m.membership_number}/payments`} email={email ?? m.email} defaultPayer={m.name} businessId={m.business_id} onSubmitted={reload} />
        </div>
        <Card title="Detail">
          <DetailList
            items={[
              ["Nama", m.name],
              ["Email", m.email],
              ["Institusi", m.institution],
              ["Biaya", money(m.amount)],
              ["Mulai", fmtDate(m.starts_at)],
              ["Berakhir", fmtDate(m.ends_at)],
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

export function MemberCard({ m }: { m: Membership }) {
  return (
    <div className="relative overflow-hidden rounded-2xl p-6 text-white shadow-lg" style={{ background: "var(--gradient-brand)" }}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/80">
            <BadgeCheck size={16} /> {m.plan?.name} member
          </p>
          <p className="mt-6 text-2xl font-bold">{m.name}</p>
          <p className="font-mono text-sm tracking-widest text-white/85">{m.membership_number}</p>
          <p className="mt-4 text-xs text-white/80">Berlaku s.d. {fmtDate(m.ends_at, "long")}</p>
        </div>
        <div className="rounded-lg bg-white p-2">
          <QrCode value={m.membership_number} size={96} />
        </div>
      </div>
    </div>
  );
}
