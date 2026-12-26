import { useState, type FormEvent } from "react";
import { BadgeCheck, Laptop, LogOut, ReceiptText, ShieldCheck, Smartphone, Ticket, Trophy } from "lucide-react";
import { Link } from "react-router-dom";

import TicketCard from "@/components/TicketCard";
import { Alert, Badge, Button, Card, EmptyState, Field, Input, PageHeader, Pagination, Spinner, StatusBadge } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import api, { apiError } from "@/lib/api";
import { fmtDate, money, relative } from "@/lib/format";
import { notify } from "@/lib/toast";
import type { DeviceSession, Membership, Order, Paginated, Registration, Ticket as TicketT, User } from "@/lib/types";
import { MemberCard } from "../public/Membership";

export function MyTickets() {
  const { data, loading } = useApi<{ data: TicketT[] }>("/me/tickets");
  const [showPast, setShowPast] = useState(false);
  const tickets = data?.data ?? [];
  const now = Date.now();
  const upcoming = tickets.filter((t) => !t.event || new Date(t.event.starts_at).getTime() > now - 86_400_000);
  const past = tickets.filter((t) => !upcoming.includes(t));
  const list = showPast ? past : upcoming;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tiket saya"
        subtitle="Tunjukkan QR code saat check-in."
        actions={
          <div className="flex rounded-lg bg-white p-1 ring-1 ring-line dark:bg-surface">
            {[false, true].map((value) => (
              <button key={String(value)} onClick={() => setShowPast(value)} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${showPast === value ? "bg-brand text-white" : "text-body"}`}>
                {value ? `Lampau (${past.length})` : `Mendatang (${upcoming.length})`}
              </button>
            ))}
          </div>
        }
      />
      {loading ? (
        <Spinner />
      ) : list.length ? (
        list.map((t) => <TicketCard key={t.id} ticket={t} />)
      ) : (
        <Card>
          <EmptyState icon={<Ticket size={22} />} title="Belum ada tiket" description="Tiket muncul di sini setelah pembayaran diverifikasi." action={<Link to="/events"><Button>Cari event</Button></Link>} />
        </Card>
      )}
    </div>
  );
}

export function MyOrders() {
  const [page, setPage] = useState(1);
  const { data, loading } = useApi<Paginated<Order>>("/me/orders", { page });

  return (
    <div className="space-y-5">
      <PageHeader title="Pesanan" subtitle="Semua pesanan tiket yang terhubung dengan email akun ini." />
      {loading && !data ? (
        <Spinner />
      ) : data?.data.length ? (
        <>
          <div className="space-y-3">
            {data.data.map((o) => (
              <Link key={o.id} to={`/orders/${o.code}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-5 py-4 transition hover:border-brand dark:bg-surface">
                <div>
                  <p className="font-semibold text-ink">{o.event?.title}</p>
                  <p className="text-xs text-faint">
                    {o.code} · {fmtDate(o.created_at, "datetime")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-ink">{money(o.total)}</span>
                  <StatusBadge status={o.status} />
                </div>
              </Link>
            ))}
          </div>
          <Pagination page={data} onPage={setPage} />
        </>
      ) : (
        <Card>
          <EmptyState icon={<ReceiptText size={22} />} title="Belum ada pesanan" />
        </Card>
      )}
    </div>
  );
}

export function MyCompetitions() {
  const { data, loading } = useApi<{ data: Registration[] }>("/me/competition-registrations");
  return (
    <div className="space-y-5">
      <PageHeader title="Kompetisi" subtitle="Pendaftaran tim atau individu kamu." />
      {loading ? (
        <Spinner />
      ) : data?.data.length ? (
        data.data.map((r) => (
          <Link key={r.id} to={`/registrations/${r.code}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-5 py-4 transition hover:border-brand dark:bg-surface">
            <div>
              <p className="font-semibold text-ink">{r.competition?.name}</p>
              <p className="text-xs text-faint">
                {r.team_name ?? r.contact_name} · {r.code} · {r.members_count} anggota
              </p>
            </div>
            <div className="flex items-center gap-2">
              {r.rank && <Badge tone="warn">{r.rank}</Badge>}
              {r.stage && !r.rank && <Badge tone="brand">{r.stage}</Badge>}
              <StatusBadge status={r.status} />
            </div>
          </Link>
        ))
      ) : (
        <Card>
          <EmptyState icon={<Trophy size={22} />} title="Belum mendaftar kompetisi" action={<Link to="/competitions"><Button>Lihat kompetisi</Button></Link>} />
        </Card>
      )}
    </div>
  );
}

export function MyMemberships() {
  const { data, loading } = useApi<{ data: Membership[] }>("/me/memberships");
  const active = data?.data.find((m) => m.status === "active");
  return (
    <div className="space-y-5">
      <PageHeader title="Membership" actions={<Link to="/membership"><Button variant="subtle">Lihat paket</Button></Link>} />
      {loading ? (
        <Spinner />
      ) : (
        <>
          {active && <MemberCard m={active} />}
          {data?.data.length ? (
            data.data.map((m) => (
              <Link key={m.id} to={`/memberships/${m.membership_number}`} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-5 py-4 transition hover:border-brand dark:bg-surface">
                <div>
                  <p className="font-semibold text-ink">{m.plan?.name}</p>
                  <p className="text-xs text-faint">
                    {m.membership_number} · {m.ends_at ? `s.d. ${fmtDate(m.ends_at)}` : "belum aktif"}
                  </p>
                </div>
                <StatusBadge status={m.status} />
              </Link>
            ))
          ) : (
            <Card>
              <EmptyState icon={<BadgeCheck size={22} />} title="Belum menjadi member" />
            </Card>
          )}
        </>
      )}
    </div>
  );
}

export function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name ?? "", phone: user?.phone ?? "", institution: user?.institution ?? "" });
  const [pw, setPw] = useState({ current_password: "", password: "", password_confirmation: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<"profile" | "password" | null>(null);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving("profile");
    setErrors({});
    try {
      const { data } = await api.put<{ data: User }>("/auth/profile", form);
      setUser(data.data);
      notify.success("Profil disimpan.");
    } catch (error) {
      setErrors(apiError(error).fields);
    } finally {
      setSaving(null);
    }
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSaving("password");
    setErrors({});
    try {
      const { data } = await api.put<{ message: string }>("/auth/password", pw);
      notify.success(data.message);
      setPw({ current_password: "", password: "", password_confirmation: "" });
    } catch (error) {
      setErrors(apiError(error).fields);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Profil" subtitle={user?.email} />
      {user?.bantoo_linked && <Alert tone="info">Akun ini terhubung dengan akun Bantoo (login SSO).</Alert>}
      <Card title="Data diri">
        <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama" required error={errors.name} className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="No. HP" error={errors.phone}>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label="Institusi" error={errors.institution}>
            <Input value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
          </Field>
          <div>
            <Button type="submit" loading={saving === "profile"}>
              Simpan
            </Button>
          </div>
        </form>
      </Card>
      <Card title="Ganti kata sandi">
        <form onSubmit={savePassword} className="grid gap-4 sm:grid-cols-3">
          <Field label="Kata sandi saat ini" error={errors.current_password}>
            <Input type="password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} autoComplete="current-password" />
          </Field>
          <Field label="Kata sandi baru" error={errors.password}>
            <Input type="password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} autoComplete="new-password" />
          </Field>
          <Field label="Ulangi">
            <Input type="password" value={pw.password_confirmation} onChange={(e) => setPw({ ...pw, password_confirmation: e.target.value })} autoComplete="new-password" />
          </Field>
          <p className="text-xs text-faint sm:col-span-3">Setelah diganti, semua sesi di perangkat lain otomatis dikeluarkan.</p>
          <div>
            <Button type="submit" loading={saving === "password"}>
              Ganti kata sandi
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function Sessions() {
  const { session, refresh } = useAuth();
  const { data, loading, reload } = useApi<{ data: DeviceSession[] }>("/auth/sessions");
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    try {
      await fn();
      await reload();
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sesi & perangkat"
        subtitle="Setiap login membuat satu sesi. Keluarkan perangkat yang tidak Anda kenali."
        actions={
          <Button variant="secondary" icon={<LogOut size={16} />} loading={busy === "others"} onClick={() => run("others", async () => notify.success((await api.post<{ message: string }>("/auth/logout-others")).data.message))}>
            Keluarkan perangkat lain
          </Button>
        }
      />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-success/10 p-2.5 text-success">
              <ShieldCheck size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Sesi ini berakhir {relative(session?.expiresAt)}</p>
              <p className="text-xs text-faint">
                {fmtDate(session?.expiresAt, "datetime")} · {session?.remember ? "Ingat saya (30 hari, diperpanjang otomatis)" : "Sesi 8 jam, diperpanjang otomatis selama Anda aktif"}
              </p>
            </div>
          </div>
          <Button variant="subtle" loading={busy === "refresh"} onClick={() => run("refresh", async () => { await refresh(); notify.success("Token diperbarui."); })}>
            Perbarui token sekarang
          </Button>
        </div>
      </Card>
      {loading && !data ? (
        <Spinner />
      ) : (
        <Card bodyClassName="divide-y divide-line">
          {data?.data.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-app p-2.5 text-body">{/Android|iPhone|iPad|Ponsel/i.test(s.device) ? <Smartphone size={20} /> : <Laptop size={20} />}</div>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {s.device} {s.current && <Badge tone="success">Perangkat ini</Badge>}
                  </p>
                  <p className="text-xs text-faint">
                    {s.ip_address} · aktif {relative(s.last_used_at ?? s.created_at)} · masuk {fmtDate(s.created_at, "datetime")} · berakhir {fmtDate(s.expires_at, "datetime")}
                  </p>
                </div>
              </div>
              {!s.current && (
                <Button size="sm" variant="secondary" loading={busy === `s${s.id}`} onClick={() => run(`s${s.id}`, () => api.delete(`/auth/sessions/${s.id}`))}>
                  Keluarkan
                </Button>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
