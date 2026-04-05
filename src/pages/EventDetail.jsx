import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Plus, Calendar, MapPin, Users as UsersIcon, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StatusBadge from "../components/StatusBadge";
import CurrencyDisplay from "../components/CurrencyDisplay";
import EventFunctions from "../components/events/EventFunctions";
import EventChecklist from "../components/events/EventChecklist";
import EventCallLogs from "../components/events/EventCallLogs";
import EventFiles from "../components/events/EventFiles";
import EventExpenses from "../components/events/EventExpenses";
import EventFinanceSummary from "../components/events/EventFinanceSummary";
import EventTodoTimeline from "../components/events/EventTodoTimeline";
import EventFormDialog from "../components/events/EventFormDialog";
import ClientPayment from "../components/events/ClientPayment";
import EventQuotation from "../components/events/EventQuotation";
import { format } from "date-fns";

export default function EventDetail() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);

  const loadEvent = async () => {
    const [events, userData] = await Promise.all([
      base44.entities.Event.filter({ id }),
      base44.entities.User.list().catch(() => []),
    ]);
    setUsers(userData);
    if (events.length > 0) setEvent(events[0]);
    setLoading(false);
  };

  useEffect(() => { loadEvent(); }, [id]);

  const handleSave = async (data) => {
    await base44.entities.Event.update(id, data);
    setShowEdit(false);
    loadEvent();
  };

  const handleEventUpdate = () => loadEvent();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="text-center py-16">
        <p className="text-lg font-semibold">Event not found</p>
        <Link to="/events" className="text-primary text-sm hover:underline">Back to Events</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <Link to="/events" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" /> Events
        </Link>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight font-display">{event.event_name}</h1>
            <StatusBadge status={event.event_status} />
            <StatusBadge status={event.financial_status || "Collection Pending"} />
          </div>
          <p className="text-sm text-muted-foreground mt-1">{event.client_name}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowEdit(true)}>Edit Event</Button>
        </div>
      </div>

      {/* Quick Info */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-lg bg-card border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <Calendar className="h-3.5 w-3.5" /> Dates
          </div>
          <p className="text-sm font-medium">
            {format(new Date(event.start_date), "MMM d")}
            {event.end_date ? ` - ${format(new Date(event.end_date), "MMM d, yyyy")}` : ""}
          </p>
        </div>
        <div className="rounded-lg bg-card border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <MapPin className="h-3.5 w-3.5" /> Venue
          </div>
          <p className="text-sm font-medium">{event.venue || "TBD"}</p>
        </div>
        <div className="rounded-lg bg-card border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <UsersIcon className="h-3.5 w-3.5" /> Guests
          </div>
          <p className="text-sm font-medium">{event.guest_count || "TBD"}</p>
        </div>
        <div className="rounded-lg bg-card border border-border p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
            <IndianRupee className="h-3.5 w-3.5" /> Event Value
          </div>
          <p className="text-sm font-bold"><CurrencyDisplay amount={event.total_event_value} /></p>
        </div>
      </div>

      {/* Finance Summary */}
      <EventFinanceSummary event={event} eventId={id} />

      {/* Tabs */}
      <Tabs defaultValue="todo" className="space-y-4">
        <div className="overflow-x-auto pb-1">
        <TabsList className="bg-secondary/50 flex w-max min-w-full">
          <TabsTrigger value="todo">To-Do & Timeline</TabsTrigger>
          <TabsTrigger value="functions">Functions</TabsTrigger>
          <TabsTrigger value="checklist">Checklist</TabsTrigger>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="calls">Call Logs</TabsTrigger>
          <TabsTrigger value="quotation">Quotation</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
        </TabsList>
        </div>
        <TabsContent value="todo"><EventTodoTimeline eventId={id} event={event} /></TabsContent>
        <TabsContent value="functions"><EventFunctions eventId={id} /></TabsContent>
        <TabsContent value="checklist"><EventChecklist eventId={id} /></TabsContent>
        <TabsContent value="expenses"><EventExpenses eventId={id} /></TabsContent>
        <TabsContent value="payments"><ClientPayment event={event} onEventUpdate={handleEventUpdate} /></TabsContent>
        <TabsContent value="calls"><EventCallLogs eventId={id} /></TabsContent>
        <TabsContent value="quotation"><EventQuotation event={event} /></TabsContent>
        <TabsContent value="files"><EventFiles eventId={id} /></TabsContent>
      </Tabs>

      <EventFormDialog open={showEdit} onOpenChange={setShowEdit} event={event} onSave={handleSave} users={users} />
    </div>
  );
}