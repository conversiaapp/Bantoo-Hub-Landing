import type { BusinessMembership, BusinessType } from "./types";

/**
 * The penyelenggara (business) the participant is looking at in "Akun saya".
 *
 * One account can be registered with several businesses (e.g. classes at two
 * course providers). After login the participant picks one; account lists
 * (/me/...) are then filtered with ?business=<id>.
 */

const KEY = "bantoo_landing.business";

type Listener = (current: BusinessMembership | null) => void;
const listeners = new Set<Listener>();
let current: BusinessMembership | null = null;

export function storedBusinessId(): number | null {
  const raw = localStorage.getItem(KEY);
  return raw && /^\d+$/.test(raw) ? Number(raw) : null;
}

export function currentBusiness(): BusinessMembership | null {
  return current;
}

export function setCurrentBusiness(membership: BusinessMembership | null) {
  current = membership;
  if (membership) localStorage.setItem(KEY, String(membership.business.id));
  else localStorage.removeItem(KEY);
  listeners.forEach((listener) => listener(current));
}

export function subscribeBusiness(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** "My ..." list endpoints that are filtered by the selected business. */
const FILTERED = /^\/me\/(tickets|orders|competition-registrations|memberships|education\/(courses|bookmarks|schedule|quizzes))$/;

export function shouldFilter(url: string | undefined): boolean {
  return Boolean(url && FILTERED.test(url));
}

export const TYPE_LABELS: Record<BusinessType, string> = {
  event: "Event & Tiket",
  competition: "Kompetisi",
  education: "Edukasi",
};
