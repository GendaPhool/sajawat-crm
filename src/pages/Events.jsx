import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, PartyPopper, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import EmptyState from "../components/EmptyState";
import EventFormDialog from "../components/events/EventFormDialog";
import EventCard from "../components/events/EventCard";
import EventDetailPane from "../components/events/EventDetailPane";
import MobileFullPage from "../components/MobileFullPage";

const ALL_STATUSES = ["Planning", "Confirmed", "In Execution", "Completed", "Lost"];

export default function Events() {
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [managerFilter, setManagerFilter] = useState("all");
  const [salesFilter, setSalesFilter] = useState("all");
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

  // Derive unique managers and sales owners from events
  const allManagers = [...new Set(events.map(e => e.event_manager).filter(Boolean))].sort();
  const allSalesOwners = [...new Set(events.map(e => e.sales_owner).filter(Boolean))].sort();

  const filtered = events.filter(e => {
    const matchSearch = !search || e.event_name?.toLowerCase().includes(search.toLowerCase()) || e.client_name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || e.event_status === statusFilter;
    const matchManager = managerFilter === "all" || e.event_manager === managerFilter;
    const matchSales = salesFilter === "all" || e.sales_owner === salesFilter;
    return matchSearch && matchStatus && matchManager && matchSales;
  });

  const countForStatus = (s) => events.filter(e => e.event_status === s).length;

  const handleSave = async (data) => {
    if (editingEvent) {
      await base44.entities.Event.update(editingEvent.id, data);
      setSelectedEvent({ ...editingEvent, ...data });
    } else {
      const newEvent = await base44.entities.Event.create(data);
      // Auto-create customer if not exists
      if (data.client_name && data.client_phone) {
        const existing = await base44.entities.Customer.filter({ phone: data.client_phone }).catch(() => []);
        if (existing.length === 0) {
          await base44.entities.Customer.create({
            client_name: data.client_name,
            phone: data.client_phone,
            email: data.client_email || "",
            lead_id: data.lead_id || "",
          });
        }
      }
    }
    setShowForm(false);
    setEditingEvent(null);
    loadEvents();
  };

  const handleEdit = (event) => { setEditingEvent(event); setShowForm(true); };
  const handleSelect = (event) => setSelectedEvent(prev => prev?.id === event.id ? null : event);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Events</h1>
          <p className="text-sm text-muted-foreground">{events.length} total events</p>
        </div>
        <Button onClick={() => { setEditingEvent(null); setShowForm(true); }} className="gap-2 self-start sm:self-auto">
          <Plus className="h-4 w-4" /> Create Event
        </Button>
      </div>

      {/* Status filter pills with counts */}
      <div className="flex flex-wrap gap-2 shrink-0">
        <button
          onClick={() => setStatusFilter("all")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${statusFilter === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}
        >
          All <span className="ml-1 opacity-70">({events.length})</span>
        </button>
        {ALL_STATUSES.map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${statusFilter === s ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}
          >
            {s} <span className="ml-1 opacity-70">({countForStatus(s)})</span>
          </button>
        ))}
      </div>

      {/* Search + Manager/Sales filters */}
      <div className="flex flex-col sm:flex-row gap-2 shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search events..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={managerFilter} onValueChange={setManagerFilter}>
          <SelectTrigger className="w-44 h-9 text-xs"><SelectValue placeholder="Event Manager" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Managers</SelectItem>
            {allManagers.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={salesFilter} onValueChange={setSalesFilter}>
          <SelectTrigger className="w-44 h-9 text-xs"><SelectValue placeholder="Sales Owner" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sales</SelectItem>
            {allSalesOwners.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Side-by-side layout */}
      {filtered.length === 0 ? (
        <EmptyState icon={PartyPopper} title="No events found" description="Create your first event" action={<Button onClick={() => setShowForm(true)}>Create Event</Button>} />
      ) : (
        <div className="flex gap-4 flex-1 min-h-0">
          <div className={`flex flex-col gap-2 overflow-y-auto transition-all duration-300 ${selectedEvent ? "w-full md:w-80 lg:w-96 shrink-0" : "w-full"}`}>
            {filtered.map(event => (
              <EventCard key={event.id} event={event} selected={selectedEvent?.id === event.id} onClick={() => handleSelect(event)} />
            ))}
          </div>
          {selectedEvent && (
            <div className="hidden md:flex flex-1 rounded-xl border border-border bg-card overflow-hidden min-h-[500px]">
              <EventDetailPane event={selectedEvent} onEdit={handleEdit} />
            </div>
          )}
        </div>
      )}

      <EventFormDialog open={showForm} onOpenChange={setShowForm} event={editingEvent} onSave={handleSave} users={users} />
      <MobileFullPage open={!!selectedEvent} onClose={() => setSelectedEvent(null)}>
        <EventDetailPane event={selectedEvent} onEdit={(ev) => { setSelectedEvent(null); handleEdit(ev); }} />
      </MobileFullPage>
    </div>
  );
}