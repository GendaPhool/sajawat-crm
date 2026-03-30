import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Plus, PartyPopper, Search, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import CurrencyDisplay from "../components/CurrencyDisplay";
import EventFormDialog from "../components/events/EventFormDialog";
import { format } from "date-fns";

const ALL_STATUSES = ["Planning", "Confirmed", "In Execution", "Completed", "Lost"];

export default function Events() {
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  const loadEvents = async () => {
    const [data, userData] = await Promise.all([
      base44.entities.Event.list("-created_date", 100),
      base44.entities.User.list().catch(() => []),
    ]);
    setEvents(data);
    setUsers(userData);
    setLoading(false);
  };

  useEffect(() => { loadEvents(); }, []);

  const filtered = events.filter(e => {
    const matchSearch = !search || e.event_name?.toLowerCase().includes(search.toLowerCase()) || e.client_name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || e.event_status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleSave = async (data) => {
    if (editingEvent) {
      await base44.entities.Event.update(editingEvent.id, data);
    } else {
      await base44.entities.Event.create(data);
    }
    setShowForm(false);
    setEditingEvent(null);
    loadEvents();
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Events</h1>
          <p className="text-sm text-muted-foreground mt-1">{events.length} total events</p>
        </div>
        <Button onClick={() => { setEditingEvent(null); setShowForm(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Create Event
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search events..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setStatusFilter("all")} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${statusFilter === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>All</button>
          {ALL_STATUSES.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${statusFilter === s ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>{s}</button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={PartyPopper} title="No events found" description="Create your first event" action={<Button onClick={() => setShowForm(true)}>Create Event</Button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(event => (
            <div key={event.id} className="rounded-xl bg-card border border-border p-5 hover:shadow-lg transition-all hover:border-primary/30">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <Link to={`/events/${event.id}`} className="font-semibold hover:text-primary">{event.event_name}</Link>
                  <p className="text-xs text-muted-foreground mt-0.5">{event.client_name}</p>
                </div>
                <StatusBadge status={event.event_status} />
              </div>
              <div className="space-y-1 text-xs text-muted-foreground">
                {event.venue && (
                  <p className="flex items-center gap-1">
                    📍 {event.venue}
                    <a href={`https://maps.google.com/?q=${encodeURIComponent(event.venue + " " + (event.event_location || ""))}`} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="text-primary hover:underline ml-1">
                      <ExternalLink className="h-3 w-3 inline" />
                    </a>
                  </p>
                )}
                <p>📅 {format(new Date(event.start_date), "MMM d")}{event.end_date ? ` – ${format(new Date(event.end_date), "MMM d, yyyy")}` : ""}</p>
                {event.guest_count && <p>👥 {event.guest_count} guests</p>}
              </div>
              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Event Value</p>
                  <p className="text-sm font-bold"><CurrencyDisplay amount={event.total_event_value} /></p>
                </div>
                <StatusBadge status={event.payment_status || "Deposit Pending"} />
              </div>
            </div>
          ))}
        </div>
      )}

      <EventFormDialog open={showForm} onOpenChange={setShowForm} event={editingEvent} onSave={handleSave} users={users} />
    </div>
  );
}