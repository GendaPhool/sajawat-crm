import { Link } from "react-router-dom";
import { ExternalLink, Edit2, Calendar, MapPin, Users, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatusBadge from "../StatusBadge";
import CurrencyDisplay from "../CurrencyDisplay";
import { format } from "date-fns";

export default function EventDetailPane({ event, onEdit }) {
  if (!event) return (
    <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3 p-8">
      <div className="h-14 w-14 rounded-full bg-secondary flex items-center justify-center">
        <Calendar className="h-6 w-6" />
      </div>
      <p className="text-sm">Select an event to see details</p>
    </div>
  );

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="p-5 border-b border-border">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold font-display">{event.event_name}</h2>
            <p className="text-sm text-muted-foreground">{event.client_name}</p>
            {event.client_phone && <p className="text-xs text-muted-foreground">{event.client_phone}</p>}
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusBadge status={event.event_status} />
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => onEdit(event)}>
              <Edit2 className="h-3.5 w-3.5" /> Edit
            </Button>
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="p-5 space-y-4 flex-1">
        <div className="grid grid-cols-2 gap-3">
          <InfoBlock label="Start Date" value={format(new Date(event.start_date), "MMM d, yyyy")} />
          {event.end_date && <InfoBlock label="End Date" value={format(new Date(event.end_date), "MMM d, yyyy")} />}
          {event.guest_count && <InfoBlock label="Guests" value={event.guest_count} />}
          {event.event_manager && <InfoBlock label="Manager" value={event.event_manager} />}
        </div>

        {event.venue && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Venue</p>
            <p className="text-sm font-medium flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
              {event.venue}
              <a href={`https://maps.google.com/?q=${encodeURIComponent(event.venue + " " + (event.event_location || ""))}`} target="_blank" rel="noreferrer" className="text-primary ml-1">
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </p>
          </div>
        )}

        <div className="rounded-lg bg-secondary/30 p-3 grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Event Value</p>
            <p className="font-bold text-primary text-sm"><CurrencyDisplay amount={event.total_event_value} /></p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Received</p>
            <p className="font-semibold text-green-600 text-sm"><CurrencyDisplay amount={event.amount_received} /></p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Payment Status</p>
            <StatusBadge status={event.payment_status || "Deposit Pending"} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Financial</p>
            <StatusBadge status={event.financial_status || "Collection Pending"} />
          </div>
        </div>

        {event.notes && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Notes</p>
            <p className="text-sm bg-amber-50 border border-amber-100 rounded-lg p-3">{event.notes}</p>
          </div>
        )}

        <div className="pt-2">
          <Link to={`/events/${event.id}`}>
            <Button className="w-full gap-2">
              Open Full Event <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function InfoBlock({ label, value }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}