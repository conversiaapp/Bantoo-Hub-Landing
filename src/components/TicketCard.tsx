import { CalendarDays, CheckCircle2, MapPin } from "lucide-react";

import { fmtDate } from "@/lib/format";
import type { Ticket } from "@/lib/types";
import QrCode from "./QrCode";
import { Badge, StatusBadge } from "./ui";

export default function TicketCard({ ticket }: { ticket: Ticket }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-white sm:flex-row dark:bg-surface">
      <div className="flex-1 space-y-2 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{ticket.ticket_type}</Badge>
          <StatusBadge status={ticket.status} />
          {ticket.checked_in_at && (
            <Badge tone="success">
              <CheckCircle2 size={12} className="mr-1" /> Sudah check-in
            </Badge>
          )}
        </div>
        {ticket.event && <h3 className="text-lg font-semibold text-ink">{ticket.event.title}</h3>}
        <p className="text-sm text-body">
          Atas nama <span className="font-semibold text-ink">{ticket.attendee_name}</span>
        </p>
        {ticket.event && (
          <div className="space-y-1 text-xs text-body">
            <p className="flex items-center gap-2">
              <CalendarDays size={14} className="text-faint" /> {fmtDate(ticket.event.starts_at, "long")} · {fmtDate(ticket.event.starts_at, "time")}
            </p>
            <p className="flex items-center gap-2">
              <MapPin size={14} className="text-faint" /> {ticket.event.is_online ? "Online (link dikirim via email)" : [ticket.event.venue_name, ticket.event.city].filter(Boolean).join(", ")}
            </p>
          </div>
        )}
      </div>
      <div className="flex flex-col items-center justify-center gap-2 border-t border-dashed border-line bg-surface-2 p-5 sm:border-l sm:border-t-0">
        {ticket.status === "valid" ? <QrCode value={ticket.code} size={132} /> : <div className="flex h-[132px] w-[132px] items-center justify-center text-xs text-faint">Tiket dibatalkan</div>}
        <code className="text-xs font-semibold tracking-wider text-ink">{ticket.code}</code>
      </div>
    </div>
  );
}
