import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, CheckCircle2, Circle, Clock, CalendarDays, Phone, FileText, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "../StatusBadge";
import MeetingFormDialog from "../meetings/MeetingFormDialog";
import { format, isPast, isToday } from "date-fns";

export default function EventTodoTimeline({ eventId, event }) {
  const [todos, setTodos] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [callLogs, setCallLogs] = useState([]);
  const [checklists, setChecklists] = useState([]);
  const [users, setUsers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showMeeting, setShowMeeting] = useState(false);
  const [editingTodo, setEditingTodo] = useState(null);
  const [form, setForm] = useState({ action: "", owner: "", due_date: "", status: "Pending", notes: "" });

  const load = async () => {
    const [todoData, meetingData, callData, checkData, userData, leadData] = await Promise.all([
      base44.entities.Todo.filter({ event_id: eventId }),
      base44.entities.Meeting.list("-meeting_date", 200).catch(() => []),
      base44.entities.CallLog.filter({ event_id: eventId }),
      base44.entities.Checklist.filter({ event_id: eventId }),
      base44.entities.User.list().catch(() => []),
      base44.entities.Lead.list("-created_date", 50),
    ]);
    setTodos(todoData);
    // Filter meetings that belong to this event (by event_id) OR lead linked to this event
    const relatedMeetings = meetingData.filter(m => m.event_id === eventId || (event?.lead_id && m.lead_id === event.lead_id) || m.lead_name === event?.client_name);
    setMeetings(relatedMeetings);
    setCallLogs(callData);
    setChecklists(checkData);
    setUsers(userData);
    setLeads(leadData);
  };

  useEffect(() => { load(); }, [eventId]);

  const handleSave = async (e) => {
    e.preventDefault();
    const data = { ...form, event_id: eventId, event_name: event?.event_name };
    if (editingTodo) {
      await base44.entities.Todo.update(editingTodo.id, data);
    } else {
      await base44.entities.Todo.create(data);
    }
    setShowForm(false);
    setEditingTodo(null);
    setForm({ action: "", owner: "", due_date: "", status: "Pending", notes: "" });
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

  const handleSaveMeeting = async (data) => {
    await base44.entities.Meeting.create({ ...data, event_id: eventId });
    setShowMeeting(false);
    load();
  };

  // Build timeline: meetings + call logs + completed checklist items + ALL todos (done)
  const timeline = [
    ...meetings.map(m => ({ ...m, _type: "meeting", _date: new Date(m.meeting_date) })),
    ...callLogs.map(c => ({ ...c, _type: "call", _date: new Date(c.call_date) })),
    ...checklists.filter(c => c.status === "Completed").map(c => ({ ...c, _type: "task", _date: new Date(c.updated_date || c.created_date) })),
    ...todos.filter(t => t.status === "Done").map(t => ({ ...t, _type: "todo_done", _date: new Date(t.updated_date || t.created_date), _due: t.due_date })),
  ].sort((a, b) => b._date - a._date);

  const activeTodos = todos.filter(t => t.status !== "Done");
  const doneTodos = todos.filter(t => t.status === "Done");

  return (
    <div className="space-y-6">
      {/* Next Actions Section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold">Next Actions ({activeTodos.length})</h3>
          <Button size="sm" onClick={() => { setEditingTodo(null); setForm({ action: "", owner: "", due_date: "", status: "Pending", notes: "" }); setShowForm(true); }} className="gap-1">
            <Plus className="h-3.5 w-3.5" /> Add Action
          </Button>
        </div>

        {activeTodos.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-6 text-center">
            <p className="text-sm text-muted-foreground">No pending actions. Add a next action to keep this event moving.</p>
          </div>
        )}

        <div className="space-y-2">
          {activeTodos.map(todo => {
            const isOverdue = todo.due_date && isPast(new Date(todo.due_date)) && !isToday(new Date(todo.due_date));
            const isDueToday = todo.due_date && isToday(new Date(todo.due_date));
            return (
              <div key={todo.id} className={`rounded-xl border p-4 ${isOverdue ? "border-red-200 bg-red-50/50" : isDueToday ? "border-amber-200 bg-amber-50/50" : "border-border bg-card"}`}>
                <div className="flex items-start gap-3">
                  <button onClick={() => handleStatusChange(todo, "Done")} className="mt-0.5 shrink-0">
                    {todo.status === "In Progress" ? <Clock className="h-5 w-5 text-amber-500" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <p className="text-sm font-semibold">{todo.action}</p>
                      <StatusBadge status={todo.status} />
                    </div>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      {todo.owner && <span className="text-xs text-muted-foreground">👤 {todo.owner}</span>}
                      {todo.due_date && (
                        <span className={`text-xs font-medium ${isOverdue ? "text-red-500" : isDueToday ? "text-amber-600" : "text-muted-foreground"}`}>
                          📅 {format(new Date(todo.due_date), "MMM d, yyyy")}
                          {isOverdue && " · Overdue"}
                          {isDueToday && " · Due Today"}
                        </span>
                      )}
                    </div>
                    {todo.notes && <p className="text-xs text-muted-foreground mt-1">{todo.notes}</p>}
                  </div>
                </div>
                <div className="flex gap-2 mt-3 pt-2 border-t border-border/50">
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => setShowMeeting(true)}>
                    <CalendarDays className="h-3 w-3" /> Schedule Meeting
                  </Button>
                  <Button variant="ghost" size="sm" className="text-xs" onClick={() => { setEditingTodo(todo); setForm({ ...todo }); setShowForm(true); }}>Edit</Button>
                  <button onClick={() => handleStatusChange(todo, "In Progress")} className="text-xs text-amber-600 hover:underline ml-1">Mark In Progress</button>
                  <Button variant="ghost" size="sm" className="text-destructive text-xs ml-auto h-7" onClick={() => handleDelete(todo.id)}>Delete</Button>
                </div>
              </div>
            );
          })}
        </div>

        {doneTodos.length > 0 && (
          <p className="text-xs text-muted-foreground mt-3">{doneTodos.length} completed action{doneTodos.length > 1 ? "s" : ""} ✓</p>
        )}
      </div>

      {/* Activity Timeline */}
      <div className="border-t border-border pt-5">
        <h3 className="text-sm font-semibold mb-4">Activity Timeline ({timeline.length})</h3>
        {timeline.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No activity yet.</p>
        ) : (
          <div className="relative space-y-3 pl-8">
            <div className="absolute left-3 top-0 bottom-0 w-px bg-border" />
            {timeline.map((item, i) => (
              <div key={i} className="relative flex gap-3">
                <div className={`absolute -left-5 mt-1 h-6 w-6 rounded-full flex items-center justify-center shrink-0 border-2 border-background ${item._type === "meeting" ? "bg-primary/10" : item._type === "call" ? "bg-amber-100" : item._type === "todo_done" ? "bg-primary/20" : "bg-green-100"}`}>
                  {item._type === "meeting" && <Calendar className="h-3 w-3 text-primary" />}
                  {item._type === "call" && <FileText className="h-3 w-3 text-amber-600" />}
                  {item._type === "task" && <CheckCircle2 className="h-3 w-3 text-green-600" />}
                  {item._type === "todo_done" && <CheckCircle2 className="h-3 w-3 text-primary" />}
                </div>
                <div className="flex-1 rounded-lg bg-secondary/30 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="font-medium">
                      {item._type === "meeting" && `${item.meeting_type} with ${item.lead_name || "client"}`}
                      {item._type === "call" && `Call with ${item.person_contacted}`}
                      {item._type === "task" && `✓ ${item.task_name}`}
                      {item._type === "todo_done" && <span className="line-through text-muted-foreground">✓ {item.action}</span>}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs text-muted-foreground">{format(item._date, "MMM d, yyyy 'at' h:mm a")}</p>
                      {item._type === "todo_done" && item._due && <p className="text-xs text-muted-foreground">· Due: {item._due}</p>}
                    </div>
                  </div>
                  {item._type === "meeting" && item.meeting_outcome && <StatusBadge status={item.meeting_outcome} className="mt-1" />}
                  {item._type === "meeting" && item.meeting_notes && <p className="text-xs text-muted-foreground mt-1">{item.meeting_notes}</p>}
                  {item._type === "call" && item.call_notes && <p className="text-xs text-muted-foreground mt-1">{item.call_notes}</p>}
                  {item._type === "task" && item.assigned_to && <p className="text-xs text-muted-foreground mt-1">Assigned to {item.assigned_to}</p>}
                  {item._type === "todo_done" && item.owner && <p className="text-xs text-muted-foreground mt-1">👤 {item.owner}{item.notes ? ` · ${item.notes}` : ""}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Todo Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editingTodo ? "Edit Action" : "Add Next Action"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div><Label>Action *</Label><Input value={form.action} onChange={e => setForm(f => ({ ...f, action: e.target.value }))} required placeholder="What needs to be done?" /></div>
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
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">{editingTodo ? "Update" : "Add"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <MeetingFormDialog
        open={showMeeting}
        onOpenChange={setShowMeeting}
        meeting={{ lead_name: event?.client_name }}
        onSave={handleSaveMeeting}
        leads={leads}
        users={users}
      />
    </div>
  );
}