import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, PartyPopper, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import EmptyState from "../components/EmptyState";
import EventFormDialog from "../components/events/EventFormDialog";
import EventCard from "../components/events/EventCard";
import EventDetailPane from "../components/events/EventDetailPane";

const ALL_STATUSES = ["Planning", "Confirmed", "In Execution", "Completed", "Lost"];

export default function Events() {
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedEvent, setSelectedEvent] = useState(null);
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
      const updated = await base44.entities.Event.update(editingEvent.id, data);
      setSelectedEvent({ ...editingEvent, ...data });
    } else {
      await base44.entities.Event.create(data);
    }
    setShowForm(false);
    setEditingEvent(null);
    loadEvents();
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setShowForm(true);
  };

  const handleSelect = (event) => {
    setSelectedEvent(prev => prev?.id === event.id ? null : event);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Events</h1>
          <p className="text-sm text-muted-foreground">{events.length} total events</p>
        </div>
        <Button onClick={() => { setEditingEvent(null); setShowForm(true); }} className="gap-2 self-start sm:self-auto">
          <Plus className="h-4 w-4" /> Create Event
        </Button>
      </div>

      {/* Filters */}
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

      {/* Side-by-side layout */}
      {filtered.length === 0 ? (
        <EmptyState icon={PartyPopper} title="No events found" description="Create your first event" action={<Button onClick={() => setShowForm(true)}>Create Event</Button>} />
      ) : (
        <div className="flex gap-4 flex-1 min-h-0">
          {/* Card list */}
          <div className={`flex flex-col gap-2 overflow-y-auto transition-all duration-300 ${selectedEvent ? "w-full md:w-80 lg:w-96 shrink-0" : "w-full"}`}>
            {filtered.map(event => (
              <EventCard
                key={event.id}
                event={event}
                selected={selectedEvent?.id === event.id}
                onClick={() => handleSelect(event)}
              />
            ))}
          </div>

          {/* Detail pane */}
          {selectedEvent && (
            <div className="hidden md:flex flex-1 rounded-xl border border-border bg-card overflow-hidden min-h-[500px]">
              <EventDetailPane event={selectedEvent} onEdit={handleEdit} />
            </div>
          )}
        </div>
      )}

      {/* Mobile detail sheet */}
      {selectedEvent && (
        <div className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-card border-t border-border rounded-t-2xl shadow-2xl max-h-[70vh] overflow-y-auto">
          <div className="w-10 h-1 bg-border rounded-full mx-auto mt-3 mb-1" />
          <EventDetailPane event={selectedEvent} onEdit={handleEdit} />
        </div>
      )}

      <EventFormDialog open={showForm} onOpenChange={setShowForm} event={editingEvent} onSave={handleSave} users={users} />
    </div>
  );
}