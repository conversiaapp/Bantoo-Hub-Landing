import { CalendarDays, MapPin, Video } from "lucide-react";
import { Link } from "react-router-dom";

import { fmtDate, rupiah } from "@/lib/format";
import type { EventItem } from "@/lib/types";
import { Badge } from "./ui";

export function Banner({ url, title, className = "" }: { url: string | null; title: string; className?: string }) {
  return url ? <img src={url} alt={title} className={`object-cover ${className}`} /> : null;
}

export default function EventCard({ event }: { event: EventItem }) {
  return (
    <Link to={`/events/${event.slug}`} className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white transition-colors hover:border-brand dark:bg-surface">
      <div className="relative">
        <Banner url={event.banner_url} title={event.title} className="aspect-[16/9] w-full" />
        <div className={`flex flex-wrap gap-1.5 ${event.banner_url ? "absolute inset-x-3 top-3" : "px-4 pt-4"}`}>
          {event.category && <Badge className={event.banner_url ? "bg-white/90 text-ink" : "bg-surface-2 text-body"}>{event.category}</Badge>}
          {event.is_featured && <Badge tone="brand" className={event.banner_url ? "bg-white/90" : ""}>Unggulan</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        {event.business && <p className="truncate text-xs font-medium text-brand">{event.business.name}</p>}
        <h3 className="line-clamp-2 font-semibold leading-snug text-ink group-hover:text-brand">{event.title}</h3>
        <p className="flex items-center gap-2 text-xs text-body">
          <CalendarDays size={14} className="text-faint" /> {fmtDate(event.starts_at, "datetime")}
        </p>
        <p className="flex items-center gap-2 text-xs text-body">
          {event.is_online ? <Video size={14} className="text-faint" /> : <MapPin size={14} className="text-faint" />}
          <span className="truncate">{event.is_online ? "Online" : [event.venue_name, event.city].filter(Boolean).join(", ")}</span>
        </p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-xs text-faint">Mulai dari</span>
          <span className="font-bold text-brand">{event.price_from == null ? "-" : rupiah(event.price_from)}</span>
        </div>
      </div>
    </Link>
  );
}
