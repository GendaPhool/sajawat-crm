import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search, ExternalLink, Calendar, MapPin, Users as UsersIcon, IndianRupee, Edit2, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import StatusBadge from "../components/StatusBadge";
import CurrencyDisplay from "../components/CurrencyDisplay";
import EventFormDialog from "../components/events/EventFormDialog";
import EventFinanceSummary from "../components/events/EventFinanceSummary";
import EventTodoTimeline from "../components/events/EventTodoTimeline";
import EventFunctions from "../components/events/EventFunctions";
import EventChecklist from "../components/events/EventChecklist";
import EventExpenses from "../components/events/EventExpenses";
import ClientPayment from "../components/events/ClientPayment";
import EventCallLogs from "../components/events/EventCallLogs";
import EventQuotation from "../components/events/EventQuotation";
import EventFiles from "../components/events/EventFiles";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";

const ALL_STATUSES = ["Planning", "Confirmed", "In Execution", "Completed", "Lost"];

const STATUS_COUNTS_COLOR = {
  "Planning": "bg-blue-50 text-blue-700",
  "Confirmed": "bg-green-50 text-green-700",
  "In Execution": "bg-amber-50 text-amber-700",
  "Completed": "bg-emerald-50 text-emerald-700",
  "Lost": "bg-red-50 text-red-700",
};

export default function Events() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const loadEvents = async () => {
    const [data, userData] = await Promise.all([
      base44.entities.Event.list("-created_date", 200),
      base44.entities.User.list().catch(() => []),
    ]);
    setEvents(data);
    setUsers(userData);
    setLoading(false);
  };

  useEffect(() => { loadEvents(); }, []);

  // If selected event is updated, refresh it
  const refreshSelected = async () => {
    await loadEvents();
    if (selectedEvent) {
      const updated = await base44.entities.Event.filter({ id: selectedEvent.id });
      if (updated.length) setSelectedEvent(updated[0]);
    }
  };

  const filtered = events.filter(e => {
    const matchSearch = !search || e.event_name?.toLowerCase().includes(search.toLowerCase()) || e.client_name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || e.event_status === statusFilter;
    return matchSearch && matchStatus;
  });

  const statusCounts = ALL_STATUSES.reduce((acc, s) => {
    acc[s] = events.filter(e => e.event_status === s).length;
    return acc;
  }, {});

  const handleSave = async (data) => {
    if (editingEvent) {
      await base44.entities.Event.update(editingEvent.id, data);
    } else {
      await base44.entities.Event.create(data);
    }
    setShowForm(false);
    setEditingEvent(null);
    refreshSelected();
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-4 md:-m-6 lg:-m-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card shrink-0 gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <h1 className="text-lg font-bold font-display shrink-0">Events</h1>
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search events..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
          </div>
        </div>
        <Button size="sm" onClick={() => { setEditingEvent(null); setShowForm(true); }} className="gap-1.5 shrink-0">
          <Plus className="h-3.5 w-3.5" /> Add
        </Button>
      </div>

      {/* Status Filter Bar */}
      <div className="flex items-center gap-1.5 px-4 py-2 border-b border-border bg-background shrink-0 overflow-x-auto">
        <button onClick={() => setStatusFilter("all")}
          className={`px-3 py-1 rounded-full text-xs font-medium border transition-all whitespace-nowrap ${statusFilter === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>
          All <span className="ml-1 opacity-70">{events.length}</span>
        </button>
        {ALL_STATUSES.map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-all whitespace-nowrap ${statusFilter === s ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>
            {s} <span className="ml-1 opacity-70">{statusCounts[s] || 0}</span>
          </button>
        ))}
      </div>

      {/* Split Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Event List */}
        <div className={`${selectedEvent ? "hidden md:flex" : "flex"} flex-col w-full md:w-72 lg:w-80 shrink-0 border-r border-border overflow-y-auto bg-background`}>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <p className="text-muted-foreground text-sm">No events found</p>
              <Button size="sm" className="mt-3" onClick={() => setShowForm(true)}>Create Event</Button>
            </div>
          ) : (
            filtered.map(event => (
              <button
                key={event.id}
                onClick={() => setSelectedEvent(event)}
                className={`w-full text-left px-4 py-3.5 border-b border-border hover:bg-secondary/40 transition-colors ${selectedEvent?.id === event.id ? "bg-primary/8 border-l-2 border-l-primary" : ""}`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="font-medium text-sm leading-tight line-clamp-1">{event.event_name}</p>
                  <StatusBadge status={event.event_status} className="text-xs shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground">{event.client_name}</p>
                <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                  {event.start_date && <span>📅 {format(new Date(event.start_date), "MMM d, yyyy")}</span>}
                  {event.venue && <span className="truncate">📍 {event.venue}</span>}
                </div>
                {event.total_event_value > 0 && (
                  <p className="text-xs font-semibold text-primary mt-1">
                    <CurrencyDisplay amount={event.total_event_value} />
                  </p>
                )}
              </button>
            ))
          )}
        </div>

        {/* Right: Event Detail Panel */}
        {selectedEvent ? (
          <div className="flex-1 overflow-y-auto">
            {/* Detail Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 border-b border-border bg-card/95 backdrop-blur">
              <div className="flex items-center gap-2 min-w-0">
                <button onClick={() => setSelectedEvent(null)} className="md:hidden p-1 rounded hover:bg-secondary">
                  <X className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-bold font-display truncate">{selectedEvent.event_name}</h2>
                    <StatusBadge status={selectedEvent.event_status} />
                    <StatusBadge status={selectedEvent.financial_status || "Collection Pending"} />
                  </div>
                  <p className="text-xs text-muted-foreground">{selectedEvent.client_name}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button size="sm" variant="outline" className="gap-1 text-xs"
                  onClick={() => { setEditingEvent(selectedEvent); setShowForm(true); }}>
                  <Edit2 className="h-3 w-3" /> Edit
                </Button>
                <Link to={`/events/${selectedEvent.id}`}>
                  <Button size="sm" variant="outline" className="gap-1 text-xs">
                    <ExternalLink className="h-3 w-3" /> Full View
                  </Button>
                </Link>
              </div>
            </div>

            {/* Quick Info Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 border-b border-border">
              <div className="rounded-lg bg-secondary/30 p-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1"><Calendar className="h-3 w-3" /> Dates</div>
                <p className="text-sm font-medium">
                  {format(new Date(selectedEvent.start_date), "MMM d")}
                  {selectedEvent.end_date ? ` – ${format(new Date(selectedEvent.end_date), "MMM d")}` : ""}
                </p>
              </div>
              <div className="rounded-lg bg-secondary/30 p-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1"><MapPin className="h-3 w-3" /> Venue</div>
                <p className="text-sm font-medium truncate">{selectedEvent.venue || "TBD"}</p>
              </div>
              <div className="rounded-lg bg-secondary/30 p-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1"><UsersIcon className="h-3 w-3" /> Guests</div>
                <p className="text-sm font-medium">{selectedEvent.guest_count || "TBD"}</p>
              </div>
              <div className="rounded-lg bg-secondary/30 p-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1"><IndianRupee className="h-3 w-3" /> Value</div>
                <p className="text-sm font-bold"><CurrencyDisplay amount={selectedEvent.total_event_value} /></p>
              </div>
            </div>

            {/* Finance Summary */}
            <div className="px-4 pt-4">
              <EventFinanceSummary event={selectedEvent} eventId={selectedEvent.id} />
            </div>

            {/* Tabs */}
            <div className="px-4 pb-6 mt-2">
              <Tabs defaultValue="todo">
                <div className="overflow-x-auto pb-1">
                  <TabsList className="bg-secondary/50 flex w-max min-w-full">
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
                <TabsContent value="todo"><EventTodoTimeline eventId={selectedEvent.id} event={selectedEvent} /></TabsContent>
                <TabsContent value="functions"><EventFunctions eventId={selectedEvent.id} /></TabsContent>
                <TabsContent value="checklist"><EventChecklist eventId={selectedEvent.id} /></TabsContent>
                <TabsContent value="expenses"><EventExpenses eventId={selectedEvent.id} /></TabsContent>
                <TabsContent value="payments"><ClientPayment event={selectedEvent} onEventUpdate={refreshSelected} /></TabsContent>
                <TabsContent value="calls"><EventCallLogs eventId={selectedEvent.id} /></TabsContent>
                <TabsContent value="quotation"><EventQuotation event={selectedEvent} /></TabsContent>
                <TabsContent value="files"><EventFiles eventId={selectedEvent.id} /></TabsContent>
              </Tabs>
            </div>
          </div>
        ) : (
          <div className="hidden md:flex flex-1 items-center justify-center text-center">
            <div>
              <div className="text-4xl mb-3">🎉</div>
              <p className="font-medium text-muted-foreground">Select an event to view details</p>
              <p className="text-sm text-muted-foreground mt-1">or</p>
              <Button size="sm" className="mt-3 gap-1.5" onClick={() => setShowForm(true)}>
                <Plus className="h-3.5 w-3.5" /> Create New Event
              </Button>
            </div>
          </div>
        )}
      </div>

      <EventFormDialog open={showForm} onOpenChange={setShowForm} event={editingEvent} onSave={handleSave} users={users} />
    </div>
  );
}