import type { IssuedSession, User } from "./types";

/**
 * Client-side session store.
 *
 * The backend issues an opaque Sanctum token per login (one row in
 * personal_access_tokens, visible under Akun → Sesi & Perangkat). We keep it
 * in localStorage so every tab shares one session: logging out or refreshing
 * the token in one tab is picked up by the others through the `storage` event.
 *
 * Nothing here talks to the network — AuthProvider owns that.
 */

export interface StoredSession {
  token: string;
  expiresAt: string;
  remember: boolean;
  user: User;
}

export type EndReason = "logout" | "expired" | "revoked";

const KEY = "bantoo_hub.session";
const END_KEY = "bantoo_hub.session_end";

type Listener = (session: StoredSession | null, reason?: EndReason) => void;
const listeners = new Set<Listener>();

let cache: StoredSession | null | undefined;

function read(): StoredSession | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    return parsed?.token && parsed?.user ? parsed : null;
  } catch {
    return null;
  }
}

export function getSession(): StoredSession | null {
  if (cache === undefined) cache = read();
  return cache;
}

export function msUntilExpiry(session: StoredSession | null = getSession()): number {
  if (!session) return 0;
  return new Date(session.expiresAt).getTime() - Date.now();
}

export function isExpired(session: StoredSession | null = getSession()): boolean {
  return !session || msUntilExpiry(session) <= 0;
}

function write(session: StoredSession | null, reason?: EndReason) {
  cache = session;
  if (session) {
    localStorage.setItem(KEY, JSON.stringify(session));
    localStorage.removeItem(END_KEY);
  } else {
    localStorage.removeItem(KEY);
    if (reason) localStorage.setItem(END_KEY, reason);
  }
  listeners.forEach((listener) => listener(session, reason));
}

export function saveIssued(issued: IssuedSession) {
  write({ token: issued.token, expiresAt: issued.expires_at, remember: issued.remember, user: issued.user });
}

export function patchSession(patch: Partial<StoredSession>) {
  const current = getSession();
  if (current) write({ ...current, ...patch });
}

export function clearSession(reason: EndReason = "logout") {
  if (getSession() === null) return;
  write(null, reason);
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Another tab logged in, refreshed or logged out.
window.addEventListener("storage", (event) => {
  if (event.key !== KEY) return;
  cache = read();
  const reason = (localStorage.getItem(END_KEY) as EndReason | null) ?? "logout";
  listeners.forEach((listener) => listener(cache ?? null, cache ? undefined : reason));
});
