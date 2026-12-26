import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import api from "@/lib/api";
import { setCurrentBusiness } from "@/lib/business";
import { clearSession, getSession, msUntilExpiry, patchSession, saveIssued, subscribe, type EndReason, type StoredSession } from "@/lib/session";
import type { IssuedSession, Role, User } from "@/lib/types";

/**
 * Session lifecycle
 * ─────────────────
 *  boot      stored token → GET /auth/me. 401 clears it; otherwise the user and
 *            expiry are refreshed from the server (role changes apply at once).
 *  refresh   POST /auth/refresh rotates the token (old one revoked). Done
 *            automatically when the token nears expiry *and* the user was
 *            active recently — an idle browser is allowed to expire.
 *  warning   5 minutes before an idle session expires, `expiringIn` is set so
 *            the UI can offer "Tetap masuk".
 *  end       logout, expiry, or a 401 from any request (revoked on another
 *            device / account disabled) clears the store; every tab follows.
 */

type Status = "loading" | "authenticated" | "guest";

interface RegisterInput {
  name: string;
  email: string;
  phone?: string;
  institution?: string;
  password: string;
  password_confirmation: string;
}

interface AuthValue {
  status: Status;
  user: User | null;
  session: StoredSession | null;
  /** Milliseconds left when the session is about to expire, otherwise null. */
  expiringIn: number | null;
  /** Why the last session ended (shown once on the login page). */
  endReason: EndReason | null;
  login: (email: string, password: string, remember: boolean) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  adopt: (issued: IssuedSession) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  consumeEndReason: () => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

const WARN_BEFORE = 5 * 60_000;
const ACTIVE_WINDOW = 30 * 60_000;
const DAY = 86_400_000;
/** Rotate 8-hour sessions in their last 30 minutes, 30-day ones in their last 7 days. */
const refreshThreshold = (s: StoredSession) => (s.remember ? 7 * DAY : 30 * 60_000);

async function rotate() {
  const run = async () => {
    // Another tab may have rotated while we waited for the lock.
    const current = getSession();
    if (!current || msUntilExpiry(current) > refreshThreshold(current)) return;
    const { data } = await api.post<{ data: IssuedSession }>("/auth/refresh");
    saveIssued(data.data);
  };
  if ("locks" in navigator) await navigator.locks.request("bantoo-hub-refresh", run);
  else await run();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() => getSession());
  const [status, setStatus] = useState<Status>(() => (getSession() ? "loading" : "guest"));
  const [expiringIn, setExpiringIn] = useState<number | null>(null);
  const [endReason, setEndReason] = useState<EndReason | null>(null);
  const lastActivity = useRef(Date.now());

  useEffect(
    () =>
      subscribe((next, reason) => {
        setSession(next);
        setStatus(next ? "authenticated" : "guest");
        setExpiringIn(null);
        if (!next && reason && reason !== "logout") setEndReason(reason);
      }),
    [],
  );

  // Boot: validate the stored token once.
  useEffect(() => {
    const stored = getSession();
    if (!stored) return;
    if (msUntilExpiry(stored) <= 0) {
      clearSession("expired");
      return;
    }
    api
      .get<{ data: { user: User; session: { expires_at: string; remember: boolean } } }>("/auth/me")
      .then(({ data }) => {
        patchSession({ user: data.data.user, expiresAt: data.data.session.expires_at, remember: data.data.session.remember });
        setStatus("authenticated");
      })
      .catch((error) => {
        // 401 already cleared the session in the interceptor. A network error
        // keeps the stored session so a backend restart doesn't log people out.
        if (getSession()) setStatus("authenticated");
        else if (!error?.response) setStatus("guest");
      });
  }, []);

  // Activity tracking (cheap: one timestamp, throttled by the browser's event rate).
  useEffect(() => {
    const mark = () => {
      lastActivity.current = Date.now();
    };
    const events = ["pointerdown", "keydown", "scroll", "visibilitychange"] as const;
    events.forEach((name) => window.addEventListener(name, mark, { passive: true }));
    return () => events.forEach((name) => window.removeEventListener(name, mark));
  }, []);

  // Expiry watcher: auto-refresh when active, warn when idle, end when expired.
  useEffect(() => {
    if (!session) return;
    let busy = false;
    const tick = async () => {
      const left = msUntilExpiry(session);
      if (left <= 0) {
        clearSession("expired");
        return;
      }
      const active = Date.now() - lastActivity.current < ACTIVE_WINDOW;
      if (active && left < refreshThreshold(session) && !busy) {
        busy = true;
        await rotate().catch(() => undefined);
        busy = false;
        return;
      }
      setExpiringIn(left < WARN_BEFORE ? left : null);
    };
    void tick();
    const timer = window.setInterval(tick, 15_000);
    return () => window.clearInterval(timer);
  }, [session]);

  // While the warning is visible, tick every second for the countdown.
  useEffect(() => {
    if (expiringIn === null || !session) return;
    const timer = window.setInterval(() => {
      const left = msUntilExpiry(session);
      if (left <= 0) clearSession("expired");
      else setExpiringIn(left);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [expiringIn === null, session]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    const { data } = await api.post<{ data: IssuedSession }>("/auth/login", { email, password, remember });
    saveIssued(data.data);
    setEndReason(null);
    return data.data.user;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const { data } = await api.post<{ data: IssuedSession }>("/auth/register", input);
    saveIssued(data.data);
    return data.data.user;
  }, []);

  const adopt = useCallback((issued: IssuedSession) => {
    saveIssued(issued);
    setEndReason(null);
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await api.post<{ data: IssuedSession }>("/auth/refresh");
    saveIssued(data.data);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Token already invalid — nothing to revoke.
    }
    clearSession("logout");
    setCurrentBusiness(null);
  }, []);

  const setUser = useCallback((user: User) => patchSession({ user }), []);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user: session?.user ?? null,
      session,
      expiringIn,
      endReason,
      login,
      register,
      adopt,
      refresh,
      logout,
      setUser,
      consumeEndReason: () => setEndReason(null),
      hasRole: (...roles) => {
        const role = session?.user.role;
        return Boolean(role && (role === "superadmin" || roles.includes(role)));
      },
    }),
    [status, session, expiringIn, endReason, login, register, adopt, refresh, logout, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}

/** Can open the dashboard (owner/admin/staff of a business, or superadmin). */
export const isBackoffice = (user: User | null) => Boolean(user && (user.is_superadmin || user.manages_business));
