import { useEffect, useState } from "react";
import { Menu, Monitor, Smartphone, X } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

import { Button } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/hooks/useApi";
import type { Settings } from "@/lib/types";
import UserMenu from "./UserMenu";

/** Bantoo Hub apps, from the "hub" release of the public GitHub repo conversiaapp/Bantoo-Desktop. */
const APP_RELEASES = "https://github.com/conversiaapp/Bantoo-Desktop/releases/download/hub";
export const APP_DOWNLOADS = [
  { href: `${APP_RELEASES}/Bantoo-Hub.apk`, label: "Android", icon: Smartphone },
  { href: `${APP_RELEASES}/Bantoo-Hub-Setup.exe`, label: "Windows", icon: Monitor },
];

const NAV = [
  { to: "/events", label: "Event" },
  { to: "/competitions", label: "Kompetisi" },
  { to: "/courses", label: "Kursus" },
  { to: "/membership", label: "Membership" },
  { to: "/faq", label: "FAQ" },
  { to: "/lookup", label: "Cek Pesanan" },
];

export function useSettings() {
  return useApi<{ data: Settings }>("/public/settings").data?.data ?? {};
}

export default function PublicLayout() {
  const { status } = useAuth();
  const settings = useSettings();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location]);

  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-2 py-2 text-sm font-medium transition-colors ${isActive ? "bg-brand/10 text-brand" : "text-body hover:bg-brand/10 hover:text-brand"}`;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }} className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur dark:bg-surface/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 md:px-6">
          <Link to="/" className="flex items-center gap-2">
            <img src="/bantoo-text.png" alt="Bantoo" className="h-5 w-auto sm:h-7" />
            <span className="hidden text-lg font-semibold text-navy sm:inline">Hub</span>
          </Link>
          <nav className="hidden items-center gap-1 xl:flex">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} className={link}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {import.meta.env.VITE_HUB_DASHBOARD_URL && (
              <a className="inline-flex shrink-0 items-center rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand-hover" href={import.meta.env.VITE_HUB_DASHBOARD_URL}>
                Login Hub
              </a>
            )}
            {status === "authenticated" ? (
              <UserMenu />
            ) : status === "guest" ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link to="/login">
                  <Button variant="ghost">Masuk peserta</Button>
                </Link>
                <Link to="/register">
                  <Button variant="secondary">Daftar</Button>
                </Link>
              </div>
            ) : (
              <div className="skeleton hidden h-9 w-28 sm:block" />
            )}
            <button type="button" className="rounded-lg p-2 text-body hover:bg-app xl:hidden" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={open ? "Tutup menu" : "Buka menu"}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-line px-4 py-3 xl:hidden" onClick={() => setOpen(false)}>
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} className={link}>
                {item.label}
              </NavLink>
            ))}

            {status === "guest" && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login">
                  <Button variant="secondary" className="w-full">
                    Masuk peserta
                  </Button>
                </Link>
                <Link to="/register">
                  <Button className="w-full">Daftar</Button>
                </Link>
              </div>
            )}
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-12 bg-navy text-white/70">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3 md:px-6">
          <div>
            <img src="/bantoo-text-white.png" alt="Bantoo" className="h-7 w-auto" />
            <p className="mt-3 text-sm">{settings.hero_subtitle}</p>
            <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-white/50">Download aplikasi</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {APP_DOWNLOADS.map(({ href, label, icon: Icon }) => (
                <a key={label} href={href} className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20">
                  <Icon size={15} aria-hidden="true" />
                  {label}
                </a>
              ))}
            </div>
          </div>
          <div className="text-sm">
            <p className="mb-2 font-semibold text-white">Jelajahi</p>
            <div className="grid grid-cols-2 gap-1">
              {NAV.map((item) => (
                <Link key={item.to} to={item.to} className="hover:text-white">
                  {item.label}
                </Link>
              ))}
              <Link to="/certificates" className="hover:text-white">
                Cek Sertifikat
              </Link>
              <Link to="/daftar-bisnis" className="font-semibold text-white hover:underline">
                Daftarkan bisnis
              </Link>
            </div>
          </div>
          <div className="space-y-1 text-sm">
            <p className="mb-2 font-semibold text-white">{settings.organizer_name ?? "Bantoo Hub"}</p>
            {settings.organizer_email && <p>{settings.organizer_email}</p>}
            {settings.organizer_phone && <p>{settings.organizer_phone}</p>}
            {settings.organizer_instagram && <p>{settings.organizer_instagram}</p>}
            {settings.organizer_address && <p>{settings.organizer_address}</p>}
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs">© {new Date().getFullYear()} Bantoo Hub</div>
      </footer>
    </div>
  );
}
