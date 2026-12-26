import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import AuthLayout from "@/components/layout/AuthLayout";
import { useAuth } from "@/context/AuthContext";
import { apiError } from "@/lib/api";

const END_MESSAGES = {
  expired: "Sesi Anda telah berakhir. Silakan masuk kembali.",
  revoked: "Sesi ini dikeluarkan dari perangkat lain atau akun dinonaktifkan.",
};

/** Seeded participants (see AuthSeeder): different numbers of penyelenggara. */
const DEMO_ACCOUNTS = [
  { email: "customer@bantoo.test", note: "5 penyelenggara, 3 tipe (pilih setelah login)" },
  { email: "siti@bantoo.test", note: "Kelas di 2 bisnis edukasi (pilih setelah login)" },
  { email: "dewi@bantoo.test", note: "1 event + 1 edukasi" },
  { email: "andi@bantoo.test", note: "Hanya 1 penyelenggara (langsung masuk)" },
  { email: "rina@bantoo.test", note: "Murid les: milestone, absensi, tagihan" },
  { email: "kevin@bantoo.test", note: "Murid les Mandarin: progres, absensi, bayar, kuis" },
  { email: "baru@bantoo.test", note: "Akun baru, belum terdaftar di mana pun" },
];

export default function Login() {
  const { login, endReason, consumeEndReason } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get("redirect");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice] = useState(() => (endReason && endReason !== "logout" ? END_MESSAGES[endReason] : params.get("reset") ? "Kata sandi berhasil direset. Silakan masuk." : null));

  useEffect(() => consumeEndReason(), [consumeEndReason]);

  const signIn = async (address: string, secret: string) => {
    if (loading) return;
    setLoading(true);
    setErrors({});
    try {
      await login(address.trim(), secret, remember);
      // /account sends people with several penyelenggara to the picker first.
      const customerRedirect = redirect && redirect.startsWith("/") && !redirect.startsWith("//") && !redirect.startsWith("/admin")
        ? redirect
        : "/account";
      navigate(customerRedirect, { replace: true });
    } catch (error) {
      const info = apiError(error, "Email atau kata sandi salah.");
      setErrors({ ...info.fields, form: info.fields.email || info.fields.password ? "" : info.message });
    } finally {
      setLoading(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void signIn(email, password);
  };

  const enterDemo = (value: string) => {
    setEmail(value);
    setPassword("password123");
    void signIn(value, "password123");
  };

  return (
    <AuthLayout showSignIn={false}>
      <div className="login-wrap">
        <div className="login-card">
          <div className="login-card-header">
            <h1>Selamat Datang</h1>
            <p>Masuk untuk melihat tiket, pendaftaran kompetisi, dan kursus Anda.</p>
          </div>

          {notice && <div className="mb-4 rounded-lg border border-brand/20 bg-brand/5 px-3 py-2 text-sm text-brand-deep">{notice}</div>}

          <form onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
              {errors.email && <div className="error-text">{errors.email}</div>}
            </div>

            <div className="field">
              <div className="label-row">
                <label htmlFor="password">Kata sandi</label>
                <Link to="/forgot-password" className="forgot-link">
                  Lupa kata sandi?
                </Link>
              </div>
              <div className="pass-wrap">
                <input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" className="pass-toggle" onClick={() => setShowPassword((v) => !v)} aria-label="Tampilkan kata sandi">
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {errors.password && <div className="error-text">{errors.password}</div>}
            </div>

            <div className="check-row">
              <input id="remember" type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              <label htmlFor="remember">Ingat saya selama 30 hari</label>
            </div>

            {errors.form && (
              <div className="field">
                <div className="error-text">{errors.form}</div>
              </div>
            )}

            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? (
                <span className="inline-flex items-center justify-center gap-2">
                  <Loader2 size={18} className="animate-spin" /> Memproses…
                </span>
              ) : (
                "Masuk"
              )}
            </button>
          </form>

          <div className="register-prompt">
            Belum punya akun? <Link to={`/register${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}>Daftar</Link>
          </div>
          {import.meta.env.VITE_HUB_DASHBOARD_URL && (
            <p className="mt-3 text-center text-xs text-faint">
              Pemilik / admin bisnis? <a className="font-semibold text-brand" href={import.meta.env.VITE_HUB_DASHBOARD_URL}>Login pengelola →</a> · <Link className="font-semibold text-brand" to="/daftar-bisnis">Daftarkan bisnis</Link>
            </p>
          )}

          {import.meta.env.DEV && (
            <div className="mt-5 rounded-xl border border-dashed border-line bg-surface-2 p-3 text-xs text-body">
              <p className="mb-2 font-semibold text-ink">Pilih akun demo untuk langsung masuk</p>
              <div className="grid gap-1.5">
                {DEMO_ACCOUNTS.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    disabled={loading}
                    onClick={() => enterDemo(demo.email)}
                    className={`flex items-center justify-between gap-3 rounded-md bg-white px-2.5 py-1.5 text-left ring-1 hover:ring-brand ${email === demo.email ? "ring-brand" : "ring-line"}`}
                  >
                    <span className="font-medium text-brand">{demo.email.split("@")[0]}</span>
                    <span className="truncate text-[11px] text-faint">{demo.note}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}
