import { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Edit2, Calendar, MapPin, Users, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StatusBadge from "../StatusBadge";
import CurrencyDisplay from "../CurrencyDisplay";
import EventFunctions from "./EventFunctions";
import EventChecklist from "./EventChecklist";
import EventCallLogs from "./EventCallLogs";
import EventFiles from "./EventFiles";
import EventExpenses from "./EventExpenses";
import EventFinanceSummary from "./EventFinanceSummary";
import EventTodoTimeline from "./EventTodoTimeline";
import ClientPayment from "./ClientPayment";
import EventQuotation from "./EventQuotation";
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
      <div className="p-5 border-b border-border shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold font-display">{event.event_name}</h2>
            <p className="text-sm text-muted-foreground">{event.client_name}</p>
            {event.client_phone && <p className="text-xs text-muted-foreground">{event.client_phone}</p>}
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <StatusBadge status={event.event_status} />
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => onEdit(event)}>
                <Edit2 className="h-3.5 w-3.5" /> Edit
              </Button>
              <Link to={`/events/${event.id}`}>
                <Button size="sm" variant="ghost" className="gap-1.5">
                  <ExternalLink className="h-3.5 w-3.5" /> Full View
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Info Grid */}
      <div className="p-4 grid grid-cols-2 lg:grid-cols-4 gap-3 border-b border-border shrink-0">
        <div className="rounded-lg bg-secondary/30 p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
            <Calendar className="h-3 w-3" /> Dates
          </div>
          <p className="text-sm font-medium">
            {format(new Date(event.start_date), "MMM d")}
            {event.end_date ? ` – ${format(new Date(event.end_date), "MMM d, yy")}` : ""}
          </p>
        </div>
        <div className="rounded-lg bg-secondary/30 p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
            <MapPin className="h-3 w-3" /> Venue
          </div>
          <p className="text-sm font-medium truncate">{event.venue || "TBD"}</p>
        </div>
        <div className="rounded-lg bg-secondary/30 p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
            <Users className="h-3 w-3" /> Guests
          </div>
          <p className="text-sm font-medium">{event.guest_count || "TBD"}</p>
        </div>
        <div className="rounded-lg bg-secondary/30 p-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
            <IndianRupee className="h-3 w-3" /> Value
          </div>
          <p className="text-sm font-bold text-primary"><CurrencyDisplay amount={event.total_event_value} /></p>
        </div>
      </div>

      {/* Finance Summary */}
      <div className="px-4 pt-4 shrink-0">
        <EventFinanceSummary event={event} eventId={event.id} />
      </div>

      {/* Tabs */}
      <div className="flex-1 px-4 pb-4 pt-2 min-h-0">
        <Tabs defaultValue="todo" className="space-y-3">
          <div className="overflow-x-auto pb-1">
            <TabsList className="bg-secondary/50 flex w-max min-w-full text-xs">
              <TabsTrigger value="todo" className="text-xs">To-Do</TabsTrigger>
              <TabsTrigger value="functions" className="text-xs">Functions</TabsTrigger>
              <TabsTrigger value="checklist" className="text-xs">Checklist</TabsTrigger>
              <TabsTrigger value="expenses" className="text-xs">Expenses</TabsTrigger>
              <TabsTrigger value="payments" className="text-xs">Payments</TabsTrigger>
              <TabsTrigger value="calls" className="text-xs">Calls</TabsTrigger>
              <TabsTrigger value="quotation" className="text-xs">Quotation</TabsTrigger>
              <TabsTrigger value="files" className="text-xs">Files</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="todo"><EventTodoTimeline eventId={event.id} event={event} /></TabsContent>
          <TabsContent value="functions"><EventFunctions eventId={event.id} /></TabsContent>
          <TabsContent value="checklist"><EventChecklist eventId={event.id} /></TabsContent>
          <TabsContent value="expenses"><EventExpenses eventId={event.id} /></TabsContent>
          <TabsContent value="payments"><ClientPayment event={event} onEventUpdate={() => {}} /></TabsContent>
          <TabsContent value="calls"><EventCallLogs eventId={event.id} /></TabsContent>
          <TabsContent value="quotation"><EventQuotation event={event} /></TabsContent>
          <TabsContent value="files"><EventFiles eventId={event.id} /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}