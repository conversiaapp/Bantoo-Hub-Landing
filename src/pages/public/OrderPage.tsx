import { useEffect, useState } from "react";
import { Clock, Mail, XCircle } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import PaymentPanel from "@/components/PaymentPanel";
import TicketCard from "@/components/TicketCard";
import { Alert, Button, Card, DetailList, EmptyState, PageHeader, Spinner, StatusBadge } from "@/components/ui";
import { useApi } from "@/hooks/useApi";
import api from "@/lib/api";
import { countdown, fmtDate, money } from "@/lib/format";
import { notify } from "@/lib/toast";
import type { Order } from "@/lib/types";

export function useCountdown(until: string | null | undefined) {
  const [left, setLeft] = useState(() => (until ? new Date(until).getTime() - Date.now() : 0));
  useEffect(() => {
    if (!until) return;
    const timer = window.setInterval(() => setLeft(new Date(until).getTime() - Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [until]);
  return left;
}

export default function OrderPage() {
  const { code } = useParams();
  const [params] = useSearchParams();
  const email = params.get("email");
  const { data, loading, error, reload } = useApi<{ data: Order }>(`/public/orders/${code}`, { email: email ?? undefined });
  const order = data?.data;
  const left = useCountdown(order?.status === "pending" ? order.expires_at : null);
  const [cancelling, setCancelling] = useState(false);

  if (loading && !order) return <Spinner />;
  if (error || !order)
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState title="Pesanan tidak ditemukan" description={error ?? "Periksa kode pesanan dan email."} action={<Link to="/lookup"><Button>Cek pesanan</Button></Link>} />
      </div>
    );

  const payments = [...(order.payments ?? [])].sort((a, b) => b.id - a.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader title={`Pesanan ${order.code}`} subtitle={order.event?.title} crumbs={[{ label: "Beranda", href: "/" }, { label: "Pesanan" }]} actions={<StatusBadge status={order.status} />} />

      {order.status === "pending" && order.expires_at && (
        <Alert tone="warn">
          <span className="flex items-center gap-2">
            <Clock size={16} /> Selesaikan pembayaran dalam <b className="font-mono">{countdown(left)}</b> sebelum kuota tiket dilepas.
          </span>
        </Alert>
      )}
      {order.status === "awaiting_verification" && <Alert tone="info">Bukti pembayaran sedang diverifikasi admin. E-ticket akan dikirim ke {order.customer_email}.</Alert>}
      {order.status === "paid" && (
        <Alert tone="success">
          <span className="flex items-center gap-2">
            <Mail size={16} /> Pembayaran lunas. E-ticket juga dikirim ke {order.customer_email}.
          </span>
        </Alert>
      )}
      {(order.status === "expired" || order.status === "cancelled") && <Alert tone="danger">Pesanan ini {order.status === "expired" ? "kedaluwarsa karena tidak dibayar" : "dibatalkan"}.</Alert>}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {order.status === "paid" && order.tickets && order.tickets.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-ink">E-ticket</h2>
              {order.tickets.map((t) => (
                <TicketCard key={t.id} ticket={{ ...t, event: order.event }} />
              ))}
            </section>
          )}
          <PaymentPanel amount={order.total} canPay={order.can_pay} payments={payments} submitUrl={`/public/orders/${order.code}/payments`} email={email ?? order.customer_email} defaultPayer={order.customer_name} businessId={order.business_id} onSubmitted={reload} />
        </div>
        <div className="space-y-4">
          <Card title="Rincian">
            <div className="space-y-2 text-sm">
              {order.items?.map((item) => (
                <div key={item.id} className="flex justify-between text-body">
                  <span>
                    {item.quantity}× {item.name}
                  </span>
                  <span>{money(item.line_total)}</span>
                </div>
              ))}
              {order.discount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Diskon {order.voucher_code}</span>
                  <span>− {money(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-2 font-bold text-ink">
                <span>Total</span>
                <span>{money(order.total)}</span>
              </div>
            </div>
          </Card>
          <Card title="Pemesan">
            <DetailList
              items={[
                ["Nama", order.customer_name],
                ["Email", order.customer_email],
                ["HP", order.customer_phone],
                ["Dibuat", fmtDate(order.created_at, "datetime")],
                ["Lunas", order.paid_at ? fmtDate(order.paid_at, "datetime") : "-"],
              ]}
            />
          </Card>
          {order.can_cancel && (
            <Button
              variant="secondary"
              className="w-full"
              loading={cancelling}
              icon={<XCircle size={16} />}
              onClick={async () => {
                if (!confirm("Batalkan pesanan ini?")) return;
                setCancelling(true);
                try {
                  await api.post(`/public/orders/${order.code}/cancel`, { email: email ?? order.customer_email });
                  notify.success("Pesanan dibatalkan.");
                  await reload();
                } catch (err) {
                  notify.error(err);
                } finally {
                  setCancelling(false);
                }
              }}
            >
              Batalkan pesanan
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
