import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Edit2, Calendar, MapPin, Users, IndianRupee, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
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

export default function EventDetailPane({ event, onEdit, onDelete }) {
  const [user, setUser] = useState(null);
  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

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
      {/* Compact Header */}
      <div className="px-4 py-3 border-b border-border shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold font-display truncate">{event.event_name}</h2>
              <StatusBadge status={event.event_status} />
            </div>
            <p className="text-xs text-muted-foreground">{event.client_name}{event.client_phone ? ` · ${event.client_phone}` : ""}</p>
          </div>
          <div className="flex gap-1 shrink-0 flex-wrap">
            <Button size="sm" variant="outline" className="gap-1.5 h-7 text-xs" onClick={() => onEdit(event)}>
              <Edit2 className="h-3 w-3" /> Edit
            </Button>
            <Link to={`/events/${event.id}`}>
              <Button size="sm" variant="ghost" className="gap-1.5 h-7 text-xs">
                <ExternalLink className="h-3 w-3" /> Full View
              </Button>
            </Link>
            {user?.role === "admin" && onDelete && (
              <Button size="sm" variant="ghost" className="gap-1.5 h-7 text-xs text-destructive hover:bg-destructive/10" onClick={() => onDelete(event)}>
                <Trash2 className="h-3 w-3" /> Delete
              </Button>
            )}
          </div>
        </div>
        {/* Inline info row */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{format(new Date(event.start_date), "MMM d, yyyy")}{event.end_date ? ` – ${format(new Date(event.end_date), "MMM d")}` : ""}</span>
          {event.venue && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /><span className="truncate max-w-[140px]">{event.venue}</span></span>}
          {event.guest_count && <span className="flex items-center gap-1"><Users className="h-3 w-3" />{event.guest_count} guests</span>}
          <span className="flex items-center gap-1 font-semibold text-primary"><IndianRupee className="h-3 w-3" /><CurrencyDisplay amount={event.total_event_value} /></span>
          {event.payment_status && <StatusBadge status={event.payment_status} />}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex-1 px-4 pb-4 pt-2 min-h-0 overflow-y-auto">
        <Tabs defaultValue="todo" className="space-y-3">
          <div className="overflow-x-auto pb-1">
            <TabsList className="bg-secondary/50 flex w-max min-w-full text-xs">
              <TabsTrigger value="todo" className="text-xs">To-Do</TabsTrigger>
              <TabsTrigger value="functions" className="text-xs">Functions</TabsTrigger>
              <TabsTrigger value="checklist" className="text-xs">Checklist</TabsTrigger>
              <TabsTrigger value="finance" className="text-xs">Finance</TabsTrigger>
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
          <TabsContent value="finance"><EventFinanceSummary event={event} eventId={event.id} /></TabsContent>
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