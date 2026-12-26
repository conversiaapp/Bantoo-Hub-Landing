import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";

import AuthLayout from "@/components/layout/AuthLayout";
import { useAuth } from "@/context/AuthContext";
import api, { apiError } from "@/lib/api";
import type { BusinessMembership, BusinessType, IssuedSession } from "@/lib/types";
import { TYPE_ICONS } from "./ChooseBusiness";

const TYPES: { value: BusinessType; label: string; description: string }[] = [
  { value: "event", label: "Event & Tiket", description: "Konser, seminar, workshop. Jual tiket & check-in QR." },
  { value: "competition", label: "Kompetisi", description: "Lomba tim/individu, babak, penilaian karya." },
  { value: "education", label: "Edukasi", description: "Kursus, kelas terjadwal, kuis, daftarkan peserta." },
];

/**
 * "Daftar bisnis": creates the owner account and the first business in one
 * step. More businesses (any type) can be added later from the dashboard.
 */
export default function RegisterBusiness() {
  const { adopt } = useAuth();
  const [form, setForm] = useState({ business_type: "" as BusinessType | "", business_name: "", city: "", name: "", email: "", phone: "", password: "", password_confirmation: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<BusinessMembership | null>(null);

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      const { data } = await api.post<{ data: IssuedSession & { business: BusinessMembership } }>("/public/business/register", form);
      adopt(data.data);
      setDone(data.data.business);
    } catch (error) {
      const info = apiError(error);
      setErrors(Object.keys(info.fields).length ? info.fields : { form: info.message });
    } finally {
      setLoading(false);
    }
  };

  const dashboard = import.meta.env.VITE_HUB_DASHBOARD_URL as string | undefined;

  const field = (key: keyof typeof form, label: string, type = "text", placeholder = "", autoComplete?: string) => (
    <div className="field">
      <label htmlFor={key}>{label}</label>
      <input id={key} type={type} value={form[key]} onChange={set(key)} placeholder={placeholder} autoComplete={autoComplete} />
      {errors[key] && <div className="error-text">{errors[key]}</div>}
    </div>
  );

  if (done) {
    return (
      <AuthLayout showRegister={false}>
        <div className="login-wrap">
          <div className="login-card text-center">
            <CheckCircle2 className="mx-auto text-success" size={44} />
            <h1 className="mt-3 text-xl font-bold text-ink">Bisnis "{done.business.name}" siap!</h1>
            <p className="mt-2 text-sm text-body">
              Akun pemilik sudah dibuat. Kelola {done.business.type_label.toLowerCase()} Anda di dashboard pengelola — masuk dengan email <b>{form.email}</b>.
              Anda bisa menambah bisnis lain (tipe berbeda) dari dashboard kapan saja.
            </p>
            {dashboard && (
              <a href={`${dashboard}?email=${encodeURIComponent(form.email)}`} className="btn-login mt-6 inline-block">
                Buka dashboard pengelola
              </a>
            )}
            <div className="register-prompt">
              <Link to="/">Kembali ke beranda</Link>
            </div>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout showRegister={false}>
      <div className="login-wrap">
        <div className="login-card" style={{ maxWidth: 560 }}>
          <div className="login-card-header">
            <h1>Daftarkan Bisnis</h1>
            <p>Buka bisnis Anda di Bantoo Hub. Pilih satu tipe — bisnis lain bisa ditambah nanti.</p>
          </div>
          <form onSubmit={submit} noValidate>
            <div className="field">
              <label>Tipe bisnis</label>
              <div className="grid gap-2 sm:grid-cols-3">
                {TYPES.map((t) => {
                  const Icon = TYPE_ICONS[t.value];
                  const active = form.business_type === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, business_type: t.value }))}
                      className={`rounded-xl border p-3 text-left transition ${active ? "border-brand bg-brand/5 ring-1 ring-brand" : "border-line hover:border-brand/50"}`}
                    >
                      <Icon size={20} className={active ? "text-brand" : "text-faint"} />
                      <p className="mt-1.5 text-sm font-semibold text-ink">{t.label}</p>
                      <p className="mt-0.5 text-xs leading-snug text-body">{t.description}</p>
                    </button>
                  );
                })}
              </div>
              {errors.business_type && <div className="error-text">{errors.business_type}</div>}
            </div>
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
              {field("business_name", "Nama bisnis", "text", "mis. Akademi Data Nusantara")}
              {field("city", "Kota", "text", "Jakarta")}
            </div>
            <p className="mb-3 mt-1 text-xs font-semibold uppercase tracking-wider text-faint">Akun pemilik</p>
            {field("name", "Nama lengkap", "text", "Nama Anda", "name")}
            <div className="grid gap-3 sm:grid-cols-2">
              {field("email", "Email", "email", "nama@email.com", "email")}
              {field("phone", "No. HP", "tel", "08…", "tel")}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {field("password", "Kata sandi", "password", "Min. 8 karakter", "new-password")}
              {field("password_confirmation", "Ulangi kata sandi", "password", "", "new-password")}
            </div>
            {errors.form && (
              <div className="field">
                <div className="error-text">{errors.form}</div>
              </div>
            )}
            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? <Loader2 size={18} className="mx-auto animate-spin" /> : "Daftarkan bisnis"}
            </button>
          </form>
          <div className="register-prompt">
            Sudah punya akun? {dashboard ? <a href={dashboard}>Masuk ke dashboard</a> : "Masuk ke dashboard"} lalu pilih "Tambah bisnis".
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
