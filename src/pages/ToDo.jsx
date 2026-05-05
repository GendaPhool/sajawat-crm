import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Plus, CheckCircle2, Circle, Clock, CalendarDays } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import MeetingFormDialog from "../components/meetings/MeetingFormDialog";
import StatusBadge from "../components/StatusBadge";
import { format, isPast, isToday } from "date-fns";

export default function ToDo() {
  const [todos, setTodos] = useState([]);
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTodo, setEditingTodo] = useState(null);
  const [showMeeting, setShowMeeting] = useState(false);
  const [meetingEvent, setMeetingEvent] = useState(null);
  const [form, setForm] = useState({ event_id: "", event_name: "", action: "", owner: "", due_date: "", status: "Pending", notes: "" });
  const [eventSearch, setEventSearch] = useState("");
  const [showEventDrop, setShowEventDrop] = useState(false);
  const [statusFilter, setStatusFilter] = useState("active");
  const [ownerFilter, setOwnerFilter] = useState("all");

  const load = async () => {
    const [todoData, eventData, userData, leadData] = await Promise.all([
      base44.entities.Todo.list("-created_date", 200),
      base44.entities.Event.list("-created_date", 200),
      base44.entities.User.list().catch(() => []),
      base44.entities.Lead.list("-created_date", 200),
    ]);
    setTodos(todoData);
    setEvents(eventData);
    setUsers(userData);
    setLeads(leadData);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const eventMap = {};
  events.forEach(e => { eventMap[e.id] = e; });

  const handleSave = async (e) => {
    e.preventDefault();
    const ev = events.find(ev => ev.id === form.event_id);
    const data = { ...form, event_name: ev?.event_name || form.event_name };
    if (editingTodo) {
      await base44.entities.Todo.update(editingTodo.id, data);
    } else {
      await base44.entities.Todo.create(data);
    }
    setShowForm(false);
    setEditingTodo(null);
    setForm({ event_id: "", event_name: "", action: "", owner: "", due_date: "", status: "Pending", notes: "" });
    load();
  };

  const handleStatusChange = async (todo, status) => {
    await base44.entities.Todo.update(todo.id, { status });
    load();
  };

  const handleDelete = async (id) => {
    await base44.entities.Todo.delete(id);
    load();
  };

  const handleScheduleMeeting = (todo) => {
    const ev = eventMap[todo.event_id];
    setMeetingEvent(ev);
    setShowMeeting(true);
  };

  const handleSaveMeeting = async (data) => {
    await base44.entities.Meeting.create(data);
    setShowMeeting(false);
    setMeetingEvent(null);
  };

  const allOwners = [...new Set(todos.map(t => t.owner).filter(Boolean))].sort();

  const filtered = todos.filter(t => {
    const matchStatus = statusFilter === "active" ? t.status !== "Done" : statusFilter === "done" ? t.status === "Done" : true;
    const matchOwner = ownerFilter === "all" || t.owner === ownerFilter;
    return matchStatus && matchOwner;
  });

  const doneTodos = statusFilter === "done" ? filtered : [];

  // Sort by: overdue first, then by due_date
  const sorted = [...filtered].sort((a, b) => {
    if (!a.due_date) return 1;
    if (!b.due_date) return -1;
    return new Date(a.due_date) - new Date(b.due_date);
  });

  const overdue = sorted.filter(t => t.due_date && isPast(new Date(t.due_date)) && !isToday(new Date(t.due_date)) && t.status !== "Done");
  const dueToday = sorted.filter(t => t.due_date && isToday(new Date(t.due_date)));
  const upcoming = sorted.filter(t => !t.due_date || (!isPast(new Date(t.due_date)) && !isToday(new Date(t.due_date))));

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">To-Do</h1>
          <p className="text-sm text-muted-foreground mt-1">Next actions across all events</p>
        </div>
        <Button onClick={() => { setEditingTodo(null); setShowForm(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Add Action
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        {[["active", "Active"], ["done", "Done"], ["all", "All"]].map(([v, l]) => (
          <button key={v} onClick={() => setStatusFilter(v)} className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-all ${statusFilter === v ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>{l}</button>
        ))}
        {allOwners.length > 0 && (
          <Select value={ownerFilter} onValueChange={setOwnerFilter}>
            <SelectTrigger className="h-8 text-xs w-auto min-w-[130px]"><SelectValue placeholder="All Owners" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Owners</SelectItem>
              {allOwners.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>

      {statusFilter !== "done" && overdue.length > 0 && (
        <TodoSection title="🔴 Overdue" items={overdue} eventMap={eventMap} onStatusChange={handleStatusChange} onEdit={(t) => { setEditingTodo(t); setForm({ ...t }); setEventSearch(t.event_name || ""); setShowForm(true); }} onDelete={handleDelete} onScheduleMeeting={handleScheduleMeeting} />
      )}
      {statusFilter !== "done" && dueToday.length > 0 && (
        <TodoSection title="🟡 Due Today" items={dueToday} eventMap={eventMap} onStatusChange={handleStatusChange} onEdit={(t) => { setEditingTodo(t); setForm({ ...t }); setEventSearch(t.event_name || ""); setShowForm(true); }} onDelete={handleDelete} onScheduleMeeting={handleScheduleMeeting} />
      )}
      {statusFilter !== "done" && upcoming.length > 0 && (
        <TodoSection title="🟢 Upcoming" items={upcoming} eventMap={eventMap} onStatusChange={handleStatusChange} onEdit={(t) => { setEditingTodo(t); setForm({ ...t }); setEventSearch(t.event_name || ""); setShowForm(true); }} onDelete={handleDelete} onScheduleMeeting={handleScheduleMeeting} />
      )}
      {statusFilter === "done" && filtered.length > 0 && (
        <TodoSection title="✅ Completed" items={filtered} eventMap={eventMap} onStatusChange={handleStatusChange} onEdit={(t) => { setEditingTodo(t); setForm({ ...t }); setEventSearch(t.event_name || ""); setShowForm(true); }} onDelete={handleDelete} onScheduleMeeting={handleScheduleMeeting} />
      )}
      {filtered.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-4xl mb-3">✅</p>
          <p className="text-sm font-medium">All done! No pending actions.</p>
          <Button className="mt-4" onClick={() => setShowForm(true)}>Add Next Action</Button>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={(v) => { setShowForm(v); if (!v) { setEditingTodo(null); setEventSearch(""); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editingTodo ? "Edit Action" : "Add Next Action"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="relative">
              <Label>Event *</Label>
              <Input
                value={eventSearch}
                onChange={e => { setEventSearch(e.target.value); setShowEventDrop(true); if (!e.target.value) setForm(f => ({ ...f, event_id: "", event_name: "" })); }}
                onFocus={() => setShowEventDrop(true)}
                placeholder="Type to search events..."
              />
              {showEventDrop && eventSearch && (
                <div className="absolute z-50 w-full mt-1 rounded-lg border border-border bg-popover shadow-lg max-h-48 overflow-y-auto">
                  {events.filter(e => e.event_name?.toLowerCase().includes(eventSearch.toLowerCase())).slice(0, 10).map(e => (
                    <button key={e.id} type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-secondary flex items-center justify-between"
                      onClick={() => { setForm(f => ({ ...f, event_id: e.id, event_name: e.event_name })); setEventSearch(e.event_name); setShowEventDrop(false); }}>
                      <span>{e.event_name}</span>
                      <span className="text-xs text-muted-foreground">{e.event_status}</span>
                    </button>
                  ))}
                  {events.filter(e => e.event_name?.toLowerCase().includes(eventSearch.toLowerCase())).length === 0 && (
                    <p className="text-xs text-muted-foreground px-3 py-2">No events found</p>
                  )}
                </div>
              )}
            </div>
            <div><Label>Next Action *</Label><Input value={form.action} onChange={e => setForm(f => ({ ...f, action: e.target.value }))} required placeholder="What needs to be done?" /></div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Owner</Label>
                {users.length > 0 ? (
                  <Select value={form.owner} onValueChange={v => setForm(f => ({ ...f, owner: v }))}>
                    <SelectTrigger><SelectValue placeholder="Assign..." /></SelectTrigger>
                    <SelectContent>{users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                ) : (
                  <Input value={form.owner} onChange={e => setForm(f => ({ ...f, owner: e.target.value }))} />
                )}
              </div>
              <div><Label>Due Date</Label><Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["Pending", "In Progress", "Done"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditingTodo(null); setEventSearch(""); }}>Cancel</Button>
              <Button type="submit">{editingTodo ? "Update" : "Add"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <MeetingFormDialog
        open={showMeeting}
        onOpenChange={setShowMeeting}
        meeting={meetingEvent ? { lead_name: meetingEvent.client_name } : null}
        onSave={handleSaveMeeting}
        leads={leads}
        users={users}
      />
    </div>
  );
}

function TodoSection({ title, items, eventMap, onStatusChange, onEdit, onDelete, onScheduleMeeting }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">{title}</h2>
      <div className="space-y-2">
        {items.map(todo => {
          const event = eventMap[todo.event_id];
          const isDone = todo.status === "Done";
          return (
            <div key={todo.id} className={`rounded-xl border ${isDone ? "border-border/50 bg-secondary/20" : "border-border bg-card"} p-4 hover:shadow-sm transition-shadow`}>
              <div className="flex items-start gap-3">
                <button onClick={() => onStatusChange(todo, isDone ? "Pending" : "Done")} className="mt-0.5 shrink-0">
                  {isDone ? <CheckCircle2 className="h-5 w-5 text-green-500" /> : todo.status === "In Progress" ? <Clock className="h-5 w-5 text-amber-500" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <p className={`text-sm font-semibold ${isDone ? "line-through text-muted-foreground" : ""}`}>{todo.action}</p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusBadge status={todo.status} />
                    </div>
                  </div>
                  {event && (
                    <Link to={`/events/${todo.event_id}`} className="text-xs text-primary hover:underline mt-0.5 block">
                      🎉 {event.event_name}
                    </Link>
                  )}
                  <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                    {todo.owner && <span className="text-xs text-muted-foreground">👤 {todo.owner}</span>}
                    {todo.due_date && (
                      <span className={`text-xs font-medium ${isPast(new Date(todo.due_date)) && !isToday(new Date(todo.due_date)) && !isDone ? "text-red-500" : isToday(new Date(todo.due_date)) ? "text-amber-600" : "text-muted-foreground"}`}>
                        📅 {format(new Date(todo.due_date), "MMM d, yyyy")}
                      </span>
                    )}
                  </div>
                  {todo.notes && <p className="text-xs text-muted-foreground mt-1">{todo.notes}</p>}
                </div>
              </div>
              <div className="flex gap-2 mt-3 pt-2 border-t border-border/50">
                <Button variant="outline" size="sm" onClick={() => onScheduleMeeting(todo)} className="gap-1 text-xs">
                  <CalendarDays className="h-3.5 w-3.5" /> Schedule Meeting
                </Button>
                <Button variant="ghost" size="sm" onClick={() => onEdit(todo)} className="text-xs">Edit</Button>
                <Button variant="ghost" size="sm" className="text-destructive text-xs ml-auto" onClick={() => onDelete(todo.id)}>Delete</Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}