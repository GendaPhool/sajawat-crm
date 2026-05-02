import { Link } from "react-router-dom";
import { ExternalLink, Calendar, Users, MapPin } from "lucide-react";
import StatusBadge from "../StatusBadge";
import CurrencyDisplay from "../CurrencyDisplay";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export default function EventCard({ event, selected, onClick }) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-xl bg-card border p-4 cursor-pointer transition-all hover:shadow-md",
        selected
          ? "border-primary shadow-md ring-1 ring-primary/30"
          : "border-border hover:border-primary/30"
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <p className="font-semibold text-sm truncate">{event.event_name}</p>
          <p className="text-xs text-muted-foreground truncate">{event.client_name}</p>
        </div>
        <StatusBadge status={event.event_status} className="shrink-0" />
      </div>
      <div className="space-y-1 text-xs text-muted-foreground">
        {event.venue && (
          <p className="flex items-center gap-1 truncate">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </p>
        )}
        <p className="flex items-center gap-1">
          <Calendar className="h-3 w-3 shrink-0" />
          {format(new Date(event.start_date), "MMM d, yyyy")}
        </p>
        {event.guest_count && (
          <p className="flex items-center gap-1">
            <Users className="h-3 w-3 shrink-0" />
            {event.guest_count} guests
          </p>
        )}
      </div>
      <div className="mt-3 pt-2 border-t border-border flex items-center justify-between">
        <span className="text-xs font-bold text-primary">
          <CurrencyDisplay amount={event.total_event_value} />
        </span>
        <StatusBadge status={event.payment_status || "Deposit Pending"} />
      </div>
    </div>
  );
}