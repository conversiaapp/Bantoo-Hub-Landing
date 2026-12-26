import axios, { AxiosError } from "axios";

import { currentBusiness, shouldFilter } from "./business";
import { clearSession, getSession, isExpired } from "./session";

export const API_BASE_URL = (import.meta.env.VITE_HUB_API_BASE_URL ?? "http://127.0.0.1:8010/api").replace(/\/$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: "application/json" },
  timeout: 30000,
});

// Attach the bearer token. An already-expired token is not sent — the
// request goes out as a guest and protected endpoints answer 401.
api.interceptors.request.use((config) => {
  // Account lists show the selected penyelenggara only.
  const business = currentBusiness();
  if (business && (config.method ?? "get") === "get" && shouldFilter(config.url)) {
    config.params = { business: business.business.id, ...(config.params ?? {}) };
  }
  const session = getSession();
  if (session && !isExpired(session)) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  return config;
});

// A 401 while we hold a token means the server no longer accepts it:
// expired, revoked from another device, or the account was deactivated.
// Clearing the store notifies AuthProvider, which redirects to /login.
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ code?: string }>) => {
    const sentToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && sentToken && getSession()) {
      clearSession(isExpired() ? "expired" : "revoked");
    }
    return Promise.reject(error);
  },
);

export default api;

export interface ApiErrorInfo {
  message: string;
  status?: number;
  fields: Record<string, string>;
}

/** Normalises Laravel error payloads ({message, errors{field:[...]}}) for forms and toasts. */
export function apiError(error: unknown, fallback = "Terjadi kesalahan. Coba lagi."): ApiErrorInfo {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return { message: "Tidak dapat terhubung ke server Bantoo Hub.", fields: {} };
    }
    const data = error.response.data as { message?: string; errors?: Record<string, string[]> } | undefined;
    const fields: Record<string, string> = {};
    Object.entries(data?.errors ?? {}).forEach(([key, messages]) => {
      fields[key] = messages[0];
    });
    const first = Object.values(fields)[0];
    return { message: first ?? data?.message ?? fallback, status: error.response.status, fields };
  }
  return { message: error instanceof Error ? error.message : fallback, fields: {} };
}

/** Downloads an authenticated file (exports, PDFs, payment proofs). */
export async function downloadFile(url: string, fallbackName: string, params?: Record<string, unknown>) {
  const response = await api.get<Blob>(url, { params, responseType: "blob" });
  const disposition = String(response.headers["content-disposition"] ?? "");
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const name = match ? decodeURIComponent(match[1]) : fallbackName;
  const href = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

/** Opens an authenticated file (PDF / image) in a new tab. */
export async function openFile(url: string, params?: Record<string, unknown>) {
  const popup = window.open("", "_blank");
  const response = await api.get<Blob>(url, { params, responseType: "blob" });
  const href = URL.createObjectURL(response.data);
  if (popup) popup.location.href = href;
  else window.location.href = href;
}

/** Builds multipart bodies. Booleans become 1/0 and empty values are sent as "" so Laravel nulls them. */
export function toFormData(values: Record<string, unknown>): FormData {
  const form = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    if (value === undefined) return;
    if (value instanceof File || value instanceof Blob) form.append(key, value);
    else if (typeof value === "boolean") form.append(key, value ? "1" : "0");
    else if (value === null) form.append(key, "");
    else form.append(key, String(value));
  });
  return form;
}
