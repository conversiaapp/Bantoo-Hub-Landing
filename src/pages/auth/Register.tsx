import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import AuthLayout from "@/components/layout/AuthLayout";
import { useAuth } from "@/context/AuthContext";
import { apiError } from "@/lib/api";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: "", email: "", phone: "", institution: "", password: "", password_confirmation: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      await register(form);
      navigate(params.get("redirect") ?? "/account/tickets", { replace: true });
    } catch (error) {
      const info = apiError(error);
      setErrors(Object.keys(info.fields).length ? info.fields : { form: info.message });
    } finally {
      setLoading(false);
    }
  };

  const field = (key: keyof typeof form, label: string, type = "text", placeholder = "", autoComplete?: string) => (
    <div className="field">
      <label htmlFor={key}>{label}</label>
      <input id={key} type={type} value={form[key]} onChange={set(key)} placeholder={placeholder} autoComplete={autoComplete} />
      {errors[key] && <div className="error-text">{errors[key]}</div>}
    </div>
  );

  return (
    <AuthLayout showRegister={false}>
      <div className="login-wrap">
        <div className="login-card">
          <div className="login-card-header">
            <h1>Buat Akun</h1>
            <p>Simpan tiket, pantau pesanan, dan daftar kompetisi lebih cepat.</p>
          </div>
          <form onSubmit={submit} noValidate>
            {field("name", "Nama lengkap", "text", "Nama sesuai identitas", "name")}
            {field("email", "Email", "email", "nama@email.com", "email")}
            <div className="grid grid-cols-2 gap-3">
              {field("phone", "No. HP", "tel", "08…", "tel")}
              {field("institution", "Institusi", "text", "Kampus / sekolah")}
            </div>
            {field("password", "Kata sandi", "password", "Min. 8 karakter, huruf & angka", "new-password")}
            {field("password_confirmation", "Ulangi kata sandi", "password", "", "new-password")}
            {errors.form && (
              <div className="field">
                <div className="error-text">{errors.form}</div>
              </div>
            )}
            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? <Loader2 size={18} className="mx-auto animate-spin" /> : "Daftar"}
            </button>
          </form>
          <div className="register-prompt">
            Sudah punya akun? <Link to="/login">Masuk</Link>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
