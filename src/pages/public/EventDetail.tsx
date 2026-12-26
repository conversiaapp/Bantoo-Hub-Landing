import { useMemo, useState, type FormEvent } from "react";
import { CalendarDays, MapPin, Mic2, Minus, Plus, TicketPercent, Video } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { Banner } from "@/components/EventCard";
import { Alert, Badge, Button, Card, EmptyState, Field, Input, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import api, { apiError } from "@/lib/api";
import { fmtDate, money, rupiah } from "@/lib/format";
import type { EventItem, Order } from "@/lib/types";

export default function EventDetail() {
  const { slug } = useParams();
  const { data, loading, error } = useApi<{ data: EventItem }>(`/public/events/${slug}`);
  const event = data?.data;

  if (loading) return <Spinner />;
  if (error || !event) return <EmptyState title="Event tidak ditemukan" description={error ?? undefined} />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <Banner url={event.banner_url} title={event.title} className="aspect-[21/9] w-full rounded-lg" />
          <div>
            <div className="mb-2 flex flex-wrap gap-2">
              {event.category && <Badge tone="brand">{event.category}</Badge>}
              {event.status === "completed" && <Badge>Selesai</Badge>}
              {event.status === "cancelled" && <Badge tone="danger">Dibatalkan</Badge>}
            </div>
            <h1 className="text-2xl font-bold text-ink md:text-3xl">{event.title}</h1>
            {event.summary && <p className="mt-2 text-body">{event.summary}</p>}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Info icon={<CalendarDays size={18} />} label="Waktu" value={`${fmtDate(event.starts_at, "long")}, ${fmtDate(event.starts_at, "time")}${event.ends_at ? ` – ${fmtDate(event.ends_at, "time")}` : ""}`} />
            <Info icon={event.is_online ? <Video size={18} /> : <MapPin size={18} />} label="Lokasi" value={event.is_online ? "Online — link dikirim via email" : [event.venue_name, event.venue_address, event.city].filter(Boolean).join(", ")} />
            {event.speaker && <Info icon={<Mic2 size={18} />} label="Pembicara" value={event.speaker} />}
          </div>
          {event.description && (
            <Card title="Tentang event">
              <p className="whitespace-pre-line text-sm leading-relaxed text-body">{event.description}</p>
            </Card>
          )}
          {event.terms && (
            <Card title="Syarat & ketentuan">
              <p className="whitespace-pre-line text-sm leading-relaxed text-body">{event.terms}</p>
            </Card>
          )}
        </div>
        <div>
          <Checkout event={event} />
        </div>
      </div>
    </div>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex gap-3 rounded-lg border border-line bg-white p-4 dark:bg-surface">
      <div className="text-brand">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-faint">{label}</p>
        <p className="text-sm font-medium text-ink">{value}</p>
      </div>
    </div>
  );
}

function Checkout({ event }: { event: EventItem }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [qty, setQty] = useState<Record<number, number>>({});
  const [customer, setCustomer] = useState({ name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "" });
  const [attendees, setAttendees] = useState<string[]>([]);
  const [voucher, setVoucher] = useState("");
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const types = event.ticket_types.filter((t) => t.is_active);
  const subtotal = types.reduce((sum, t) => sum + t.price * (qty[t.id] ?? 0), 0);
  const count = Object.values(qty).reduce((a, b) => a + b, 0);
  const discount = applied ? Math.min(applied.discount, subtotal) : 0;
  const lines = useMemo(() => types.flatMap((t) => Array.from({ length: qty[t.id] ?? 0 }, () => t.name)), [types, qty]);

  const change = (id: number, delta: number, max: number) => {
    setApplied(null);
    setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(max, (q[id] ?? 0) + delta)) }));
  };

  const checkVoucher = async () => {
    setVoucherError(null);
    try {
      const { data } = await api.post<{ data: { code: string; discount: number } }>("/public/vouchers/check", { code: voucher, event_id: event.id, subtotal });
      setApplied(data.data);
    } catch (error) {
      setApplied(null);
      setVoucherError(apiError(error).message);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const { data } = await api.post<{ data: Order }>("/public/orders", {
        event_id: event.id,
        items: types.filter((t) => qty[t.id]).map((t) => ({ ticket_type_id: t.id, quantity: qty[t.id] })),
        customer,
        attendees: lines.map((_, i) => attendees[i] || null),
        voucher_code: applied?.code ?? null,
      });
      navigate(`/orders/${data.data.code}?email=${encodeURIComponent(data.data.customer_email)}`);
    } catch (error) {
      const info = apiError(error);
      setErrors(Object.keys(info.fields).length ? { ...info.fields, form: info.message } : { form: info.message });
    } finally {
      setSaving(false);
    }
  };

  if (!event.is_on_sale) {
    return (
      <Card title="Tiket">
        <Alert tone="warn">{event.status === "completed" ? "Event ini sudah selesai." : "Penjualan tiket untuk event ini sedang ditutup."}</Alert>
      </Card>
    );
  }

  return (
    <form onSubmit={submit} className="sticky top-20 space-y-4">
      <Card title="Pilih tiket" bodyClassName="divide-y divide-line">
        {types.map((t) => {
          const max = Math.min(t.max_per_order, t.remaining ?? t.max_per_order);
          return (
            <div key={t.id} className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="font-semibold text-ink">{t.name}</p>
                <p className="text-sm font-bold text-brand">{rupiah(t.price)}</p>
                {t.description && <p className="text-xs text-faint">{t.description}</p>}
                {t.unavailable_reason ? <p className="text-xs font-medium text-danger">{t.unavailable_reason}</p> : t.remaining !== null && t.remaining <= 20 && <p className="text-xs font-medium text-warn">Sisa {t.remaining}</p>}
                {t.sale_ends_at && !t.unavailable_reason && <p className="text-xs text-faint">Berakhir {fmtDate(t.sale_ends_at, "datetime")}</p>}
              </div>
              {t.unavailable_reason ? (
                <Badge tone="danger">Tidak tersedia</Badge>
              ) : (
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" onClick={() => change(t.id, -1, max)} className="grid h-8 w-8 place-items-center rounded-lg border border-line text-body hover:border-brand hover:text-brand">
                    <Minus size={14} />
                  </button>
                  <span className="w-6 text-center font-semibold text-ink">{qty[t.id] ?? 0}</span>
                  <button type="button" onClick={() => change(t.id, 1, max)} className="grid h-8 w-8 place-items-center rounded-lg border border-line text-body hover:border-brand hover:text-brand">
                    <Plus size={14} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </Card>

      {count > 0 && (
        <>
          <Card title="Data pemesan">
            <div className="space-y-3">
              <Field label="Nama" required error={errors["customer.name"]}>
                <Input value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
              </Field>
              <Field label="Email" required error={errors["customer.email"]} hint="E-ticket dikirim ke email ini.">
                <Input type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} />
              </Field>
              <Field label="No. HP" error={errors["customer.phone"]}>
                <Input value={customer.phone ?? ""} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
              </Field>
              {lines.length > 1 && (
                <div className="space-y-2 border-t border-line pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-faint">Nama peserta (opsional)</p>
                  {lines.map((name, i) => (
                    <Input key={i} placeholder={`Peserta ${i + 1} — ${name}`} value={attendees[i] ?? ""} onChange={(e) => setAttendees((a) => Object.assign([...a], { [i]: e.target.value }))} />
                  ))}
                </div>
              )}
            </div>
          </Card>

          <Card>
            <div className="mb-4 flex gap-2">
              <div className="relative flex-1">
                <TicketPercent size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                <Input value={voucher} onChange={(e) => setVoucher(e.target.value.toUpperCase())} placeholder="Kode voucher" className="pl-9" />
              </div>
              <Button variant="secondary" onClick={checkVoucher} disabled={!voucher || subtotal === 0}>
                Pakai
              </Button>
            </div>
            {voucherError && <p className="-mt-2 mb-3 text-xs text-danger">{voucherError}</p>}
            {applied && <p className="-mt-2 mb-3 text-xs text-success">Voucher {applied.code} dipakai.</p>}
            <div className="space-y-1.5 text-sm">
              <Row label={`Subtotal (${count} tiket)`} value={money(subtotal)} />
              {discount > 0 && <Row label="Diskon" value={`− ${money(discount)}`} className="text-success" />}
              <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-ink">
                <span>Total</span>
                <span>{money(subtotal - discount)}</span>
              </div>
            </div>
            {errors.form && <p className="mt-3 text-sm text-danger">{errors.form}</p>}
            <Button type="submit" size="lg" loading={saving} className="mt-4 w-full">
              {subtotal - discount === 0 ? "Ambil tiket gratis" : "Pesan sekarang"}
            </Button>
            <p className="mt-2 text-center text-xs text-faint">Kuota ditahan selama 60 menit untuk pembayaran.</p>
          </Card>
        </>
      )}
    </form>
  );
}

function Row({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex justify-between text-body ${className}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
