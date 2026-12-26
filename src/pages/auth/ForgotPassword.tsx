import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import AuthLayout from "@/components/layout/AuthLayout";
import api, { apiError } from "@/lib/api";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post<{ message: string }>("/auth/forgot-password", { email });
      setMessage(data.message);
    } catch (err) {
      setError(apiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="login-wrap">
        <div className="login-card">
          <div className="login-card-header">
            <h1>Lupa Kata Sandi</h1>
            <p>Kami kirim tautan reset ke email Anda.</p>
          </div>
          {message ? (
            <div className="rounded-lg border border-success/20 bg-success/5 px-3 py-3 text-sm text-success">{message}</div>
          ) : (
            <form onSubmit={submit}>
              <div className="field">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required />
                {error && <div className="error-text">{error}</div>}
              </div>
              <button type="submit" className="btn-login" disabled={loading}>
                {loading ? "Mengirim…" : "Kirim tautan reset"}
              </button>
            </form>
          )}
          <div className="register-prompt">
            <Link to="/login">Kembali ke login</Link>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: "", password_confirmation: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await api.post("/auth/reset-password", { ...form, token: params.get("token"), email: params.get("email") });
      navigate("/login?reset=1", { replace: true });
    } catch (err) {
      const info = apiError(err);
      setErrors(Object.keys(info.fields).length ? info.fields : { form: info.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="login-wrap">
        <div className="login-card">
          <div className="login-card-header">
            <h1>Atur Ulang Kata Sandi</h1>
            <p>{params.get("email")}</p>
          </div>
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="password">Kata sandi baru</label>
              <input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
              {errors.password && <div className="error-text">{errors.password}</div>}
            </div>
            <div className="field">
              <label htmlFor="password_confirmation">Ulangi kata sandi</label>
              <input id="password_confirmation" type="password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} autoComplete="new-password" />
            </div>
            {(errors.form || errors.email || errors.token) && (
              <div className="field">
                <div className="error-text">{errors.form || errors.email || errors.token}</div>
              </div>
            )}
            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? "Menyimpan…" : "Simpan kata sandi"}
            </button>
          </form>
        </div>
      </div>
    </AuthLayout>
  );
}
