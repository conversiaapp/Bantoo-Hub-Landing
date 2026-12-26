import { useEffect, useRef, useState } from "react";
import { ChevronDown, GraduationCap, LayoutDashboard, LogOut, MonitorSmartphone, Ticket, User as UserIcon } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { isBackoffice, useAuth } from "@/context/AuthContext";

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <span style={{ width: size, height: size }} className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
      {initials}
    </span>
  );
}

export default function UserMenu({ compact = false }: { compact?: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (!user) return null;

  const item = "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink hover:bg-app";

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex items-center gap-2 rounded-full p-0.5 pr-2 transition hover:bg-app">
        <Avatar name={user.name} />
        {!compact && (
          <span className="hidden text-left md:block">
            <span className="block max-w-36 truncate text-sm font-semibold leading-tight text-ink">{user.name}</span>
            <span className="block text-xs leading-tight text-faint">{user.role_label}</span>
          </span>
        )}
        <ChevronDown size={16} className="text-faint" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-line bg-white shadow-xl dark:bg-surface-2">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="truncate text-xs text-faint">{user.email}</p>
          </div>
          <div className="py-1" onClick={() => setOpen(false)}>
            {isBackoffice(user) && (
              <a href={import.meta.env.VITE_HUB_DASHBOARD_URL ?? "/"} className={item}>
                <LayoutDashboard size={16} className="text-faint" /> Dashboard pengelola
              </a>
            )}
            <Link to="/account" className={item}>
              <Ticket size={16} className="text-faint" /> Akun saya
            </Link>
            <Link to="/pilih-penyelenggara" className={item}>
              <GraduationCap size={16} className="text-faint" /> Pilih penyelenggara
            </Link>
            <Link to="/account/profile" className={item}>
              <UserIcon size={16} className="text-faint" /> Profil
            </Link>
            <Link to="/account/sessions" className={item}>
              <MonitorSmartphone size={16} className="text-faint" /> Sesi & perangkat
            </Link>
            <button
              type="button"
              className={`${item} border-t border-line text-danger`}
              onClick={async () => {
                await logout();
                navigate("/login", { replace: true });
              }}
            >
              <LogOut size={16} /> Keluar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
