const rupiahFormatter = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const numberFormatter = new Intl.NumberFormat("id-ID");

export const rupiah = (value: number | null | undefined) => (value ? rupiahFormatter.format(value) : value === 0 ? "Gratis" : "-");
export const money = (value: number | null | undefined) => rupiahFormatter.format(value ?? 0);
export const num = (value: number | null | undefined) => numberFormatter.format(value ?? 0);

const opts = {
  date: { day: "numeric", month: "short", year: "numeric" },
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  datetime: { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" },
  time: { hour: "2-digit", minute: "2-digit" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export function fmtDate(value: string | null | undefined, style: keyof typeof opts = "date"): string {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString("id-ID", opts[style]);
}

export function relative(value: string | null | undefined): string {
  if (!value) return "-";
  const diff = new Date(value).getTime() - Date.now();
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });
  if (abs < 60_000) return "baru saja";
  if (abs < 3_600_000) return rtf.format(Math.round(diff / 60_000), "minute");
  if (abs < 86_400_000) return rtf.format(Math.round(diff / 3_600_000), "hour");
  return rtf.format(Math.round(diff / 86_400_000), "day");
}

/** Value for <input type="datetime-local"> from an ISO string. */
export function toLocalInput(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function countdown(ms: number): string {
  if (ms <= 0) return "00:00";
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export const STATUS_LABELS: Record<string, string> = {
  pending: "Menunggu bayar",
  awaiting_verification: "Menunggu verifikasi",
  paid: "Lunas",
  accepted: "Diterima",
  rejected: "Ditolak",
  cancelled: "Dibatalkan",
  expired: "Kedaluwarsa",
  refunded: "Refund",
  confirmed: "Terkonfirmasi",
  active: "Aktif",
  valid: "Valid",
  void: "Batal",
  draft: "Draft",
  published: "Terbit",
  completed: "Selesai",
};

export const statusLabel = (status: string) => STATUS_LABELS[status] ?? status;

export const PAYABLE_LABELS: Record<string, string> = {
  order: "Tiket",
  competition_registration: "Kompetisi",
  membership: "Membership",
  education_enrollment: "Kursus",
  education_invoice: "SPP les",
};
