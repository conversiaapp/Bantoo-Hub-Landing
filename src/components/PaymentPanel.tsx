import { useState, type FormEvent } from "react";
import { Copy, Upload } from "lucide-react";

import { useApi } from "@/hooks/useApi";
import api, { apiError, toFormData } from "@/lib/api";
import { fmtDate, money } from "@/lib/format";
import { notify } from "@/lib/toast";
import type { Payment, PaymentMethod } from "@/lib/types";
import { Alert, Button, Card, Field, FileInput, Input, StatusBadge, Textarea } from "./ui";

/**
 * Manual transfer flow shared by orders, competition registrations and
 * memberships: pick a method → transfer → upload proof → admin verifies.
 */
export default function PaymentPanel({
  amount,
  canPay,
  payments = [],
  submitUrl,
  email,
  defaultPayer,
  businessId,
  onSubmitted,
}: {
  amount: number;
  canPay: boolean;
  payments?: Payment[];
  submitUrl: string;
  email?: string | null;
  defaultPayer?: string;
  /** Each business has its own accounts. */
  businessId?: number | null;
  onSubmitted: () => void;
}) {
  const methods = useApi<{ data: PaymentMethod[] }>(canPay && businessId ? "/public/payment-methods" : null, { business: businessId ?? undefined }).data?.data ?? [];
  const [methodId, setMethodId] = useState<number | null>(null);
  const [payer, setPayer] = useState(defaultPayer ?? "");
  const [account, setAccount] = useState("");
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const selected = methods.find((m) => m.id === methodId) ?? null;
  const rejected = payments.find((p) => p.status === "rejected");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api.post(submitUrl, toFormData({ payment_method_id: methodId ?? "", payer_name: payer, payer_account: account, notes, proof, email: email ?? undefined }));
      notify.success("Bukti pembayaran terkirim. Admin akan memverifikasi.");
      setProof(null);
      onSubmitted();
    } catch (error) {
      const info = apiError(error);
      setErrors(Object.keys(info.fields).length ? info.fields : { form: info.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {canPay && (
        <Card title="Pembayaran">
          {rejected && payments[0]?.status === "rejected" && (
            <div className="mb-4">
              <Alert tone="danger">Pembayaran sebelumnya ditolak: {rejected.rejection_reason}. Silakan unggah bukti yang benar.</Alert>
            </div>
          )}
          <p className="text-sm text-body">Total yang harus dibayar</p>
          <p className="mb-4 text-3xl font-bold text-ink">{money(amount)}</p>

          <div className="mb-4 grid gap-2 sm:grid-cols-2">
            {methods.map((method) => (
              <button
                key={method.id}
                type="button"
                onClick={() => setMethodId(method.id)}
                className={`rounded-lg border px-4 py-3 text-left transition ${methodId === method.id ? "border-brand bg-brand/5 ring-2 ring-brand/20" : "border-line hover:border-line-strong"}`}
              >
                <p className="text-sm font-semibold text-ink">{method.name}</p>
                <p className="text-xs text-faint">{method.type === "bank_transfer" ? "Transfer bank" : method.type === "qris" ? "QRIS" : "E-wallet"}</p>
              </button>
            ))}
          </div>
          {errors.payment_method_id && <p className="-mt-2 mb-3 text-xs text-danger">{errors.payment_method_id}</p>}

          {selected && (
            <div className="mb-4 rounded-lg bg-app p-4 text-sm">
              {selected.account_number && (
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-faint">{selected.account_name}</p>
                    <p className="font-mono text-lg font-bold tracking-wider text-ink">{selected.account_number}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Copy size={14} />}
                    onClick={() => {
                      void navigator.clipboard.writeText(selected.account_number ?? "");
                      notify.info("Nomor disalin.");
                    }}
                  >
                    Salin
                  </Button>
                </div>
              )}
              {selected.instructions && <p className="whitespace-pre-line text-body">{selected.instructions}</p>}
            </div>
          )}

          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama pengirim" required error={errors.payer_name}>
              <Input value={payer} onChange={(e) => setPayer(e.target.value)} placeholder="Sesuai rekening / akun" />
            </Field>
            <Field label="No. rekening / akun pengirim" error={errors.payer_account}>
              <Input value={account} onChange={(e) => setAccount(e.target.value)} placeholder="Opsional" />
            </Field>
            <Field label="Bukti transfer" required error={errors.proof} hint="JPG, PNG, WEBP atau PDF, maks. 5 MB" className="sm:col-span-2">
              <FileInput accept="image/*,application/pdf" file={proof} onChange={setProof} />
            </Field>
            <Field label="Catatan" className="sm:col-span-2">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
            </Field>
            {errors.form && <p className="text-sm text-danger sm:col-span-2">{errors.form}</p>}
            <div className="sm:col-span-2">
              <Button type="submit" loading={saving} icon={<Upload size={16} />} className="w-full sm:w-auto">
                Kirim bukti pembayaran
              </Button>
            </div>
          </form>
        </Card>
      )}

      {payments.length > 0 && (
        <Card title="Riwayat pembayaran" bodyClassName="divide-y divide-line">
          {payments.map((payment) => (
            <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
              <div>
                <p className="font-medium text-ink">
                  {payment.method?.name ?? "Manual"} · {money(payment.amount)}
                </p>
                <p className="text-xs text-faint">
                  {payment.code} · {fmtDate(payment.created_at, "datetime")}
                </p>
                {payment.rejection_reason && <p className="text-xs text-danger">Alasan: {payment.rejection_reason}</p>}
              </div>
              <StatusBadge status={payment.status} />
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
