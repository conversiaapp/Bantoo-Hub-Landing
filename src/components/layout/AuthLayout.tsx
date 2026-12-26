import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import "@/styles/auth.css";

/** Same shell as bantoo-frontend's AuthLayout: brand-blue page, dot grid, wordmark above the card. */
export default function AuthLayout({ children, showRegister = true, showSignIn = true }: { children: ReactNode; showRegister?: boolean; showSignIn?: boolean }) {
  return (
    <div className="auth-page">
      <nav className="auth-navbar">
        <div className="auth-navbar-left">
          <Link to="/">← Kembali ke beranda</Link>
        </div>
        <div className="auth-navbar-right">
          {showRegister && (
            <Link to="/register" className="auth-register-btn">
              Daftar
            </Link>
          )}
          {showSignIn && <Link to="/login">Masuk</Link>}
        </div>
      </nav>
      <div className="auth-container">
        <div className="auth-brand">
          <img src="/bantoo-text-white.png" alt="Bantoo" />
          <p className="mt-2 text-sm font-medium text-white">Hub</p>
        </div>
        {children}
      </div>
    </div>
  );
}
