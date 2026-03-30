import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, CheckCircle2, Circle, Clock, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "../StatusBadge";

export default function EventChecklist({ eventId }) {
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [form, setForm] = useState({ task_name: "", assigned_to: "", due_date: "", status: "Pending", priority: "Medium", notes: "" });

  const load = async () => {
    const [data, userData] = await Promise.all([
      base44.entities.Checklist.filter({ event_id: eventId }),
      base44.entities.User.list().catch(() => []),
    ]);
    setItems(data);
    setUsers(userData);
  };

  useEffect(() => { load(); }, [eventId]);

  const handleSave = async (e) => {
    e.preventDefault();
    await base44.entities.Checklist.create({ ...form, event_id: eventId });
    setShowForm(false);
    setForm({ task_name: "", assigned_to: "", due_date: "", status: "Pending", priority: "Medium", notes: "" });
    load();
  };

  const toggleStatus = async (item) => {
    const nextStatus = item.status === "Completed" ? "Pending" : item.status === "Pending" ? "In Progress" : "Completed";
    await base44.entities.Checklist.update(item.id, { status: nextStatus });
    load();
  };

  const handleDelete = async (id) => {
    await base44.entities.Checklist.delete(id);
    load();
  };

  const completed = items.filter(i => i.status === "Completed").length;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold">Checklist</h3>
          <p className="text-xs text-muted-foreground">{completed}/{items.length} completed</p>
        </div>
        <Button size="sm" onClick={() => setShowForm(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> Add Task</Button>
      </div>

      {items.length > 0 && (
        <div className="w-full bg-secondary/50 rounded-full h-2 mb-4">
          <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${items.length ? (completed / items.length) * 100 : 0}%` }} />
        </div>
      )}

      <div className="space-y-2">
        {items.map(item => (
          <div key={item.id} className="rounded-lg border border-border bg-card">
            <div className="flex items-center gap-3 p-3 hover:bg-secondary/30 transition-colors">
              <button onClick={() => toggleStatus(item)} className="shrink-0">
                {item.status === "Completed" ? <CheckCircle2 className="h-5 w-5 text-green-500" /> : item.status === "In Progress" ? <Clock className="h-5 w-5 text-amber-500" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${item.status === "Completed" ? "line-through text-muted-foreground" : ""}`}>{item.task_name}</p>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  {item.assigned_to && <span className="text-xs text-muted-foreground">👤 {item.assigned_to}</span>}
                  {item.due_date && <span className="text-xs text-muted-foreground">Due: {item.due_date}</span>}
                </div>
              </div>
              <StatusBadge status={item.priority} />
              <button onClick={() => setExpandedId(expandedId === item.id ? null : item.id)} className="text-muted-foreground hover:text-foreground">
                {expandedId === item.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              <Button variant="ghost" size="sm" className="text-destructive text-xs h-6" onClick={() => handleDelete(item.id)}>×</Button>
            </div>
            {expandedId === item.id && item.notes && (
              <div className="px-4 pb-3 pt-0 text-xs text-muted-foreground border-t border-border/50 bg-secondary/20">
                {item.notes}
              </div>
            )}
          </div>
        ))}
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Task</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div><Label>Task Name *</Label><Input value={form.task_name} onChange={e => setForm(f => ({ ...f, task_name: e.target.value }))} required /></div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Assigned To</Label>
                {users.length > 0 ? (
                  <Select value={form.assigned_to} onValueChange={v => setForm(f => ({ ...f, assigned_to: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>{users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                ) : (
                  <Input value={form.assigned_to} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} />
                )}
              </div>
              <div><Label>Due Date</Label><Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["Low", "Medium", "High", "Urgent"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Details / Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} placeholder="Task details, context, instructions..." /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Add</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}