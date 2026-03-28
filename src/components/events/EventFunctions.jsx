import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Calendar, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "../StatusBadge";
import CurrencyDisplay from "../CurrencyDisplay";

const functionTypes = ["Welcome Dinner", "Mehendi", "Haldi", "Sangeet", "Wedding Ceremony", "Reception", "Cocktail", "After Party", "Other"];

export default function EventFunctions({ eventId }) {
  const [functions, setFunctions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ function_name: "", function_type: "Wedding Ceremony", date: "", start_time: "", end_time: "", venue: "", location: "", guest_count: "", estimated_budget: "", status: "Planning", notes: "" });

  const load = async () => {
    const data = await base44.entities.EventFunction.filter({ event_id: eventId });
    setFunctions(data);
  };

  useEffect(() => { load(); }, [eventId]);

  const handleSave = async (e) => {
    e.preventDefault();
    const data = { ...form, event_id: eventId, guest_count: form.guest_count ? Number(form.guest_count) : undefined, estimated_budget: form.estimated_budget ? Number(form.estimated_budget) : undefined };
    if (editing) {
      await base44.entities.EventFunction.update(editing.id, data);
    } else {
      await base44.entities.EventFunction.create(data);
    }
    setShowForm(false);
    setEditing(null);
    setForm({ function_name: "", function_type: "Wedding Ceremony", date: "", start_time: "", end_time: "", venue: "", location: "", guest_count: "", estimated_budget: "", status: "Planning", notes: "" });
    load();
  };

  const handleEdit = (fn) => {
    setEditing(fn);
    setForm({ ...fn, guest_count: fn.guest_count || "", estimated_budget: fn.estimated_budget || "" });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    await base44.entities.EventFunction.delete(id);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold">Event Functions ({functions.length})</h3>
        <Button size="sm" onClick={() => { setEditing(null); setForm({ function_name: "", function_type: "Wedding Ceremony", date: "", start_time: "", end_time: "", venue: "", location: "", guest_count: "", estimated_budget: "", status: "Planning", notes: "" }); setShowForm(true); }} className="gap-1">
          <Plus className="h-3.5 w-3.5" /> Add Function
        </Button>
      </div>

      {functions.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">No functions added yet</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {functions.map(fn => (
            <div key={fn.id} className="rounded-xl bg-card border border-border p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold">{fn.function_name}</h4>
                  <p className="text-xs text-muted-foreground">{fn.function_type}</p>
                </div>
                <StatusBadge status={fn.status} />
              </div>
              <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                {fn.date && <p className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {fn.date} {fn.start_time && `${fn.start_time} - ${fn.end_time || ""}`}</p>}
                {fn.venue && <p className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {fn.venue}</p>}
                {fn.guest_count && <p className="flex items-center gap-1"><Users className="h-3 w-3" /> {fn.guest_count} guests</p>}
                {fn.estimated_budget && <p className="font-semibold text-primary">Budget: <CurrencyDisplay amount={fn.estimated_budget} /></p>}
              </div>
              <div className="flex gap-2 mt-3">
                <Button variant="outline" size="sm" onClick={() => handleEdit(fn)}>Edit</Button>
                <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(fn.id)}>Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{editing ? "Edit Function" : "Add Function"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <Label>Function Name *</Label>
              <Input value={form.function_name} onChange={e => setForm(f => ({ ...f, function_name: e.target.value }))} required />
            </div>
            <div>
              <Label>Type</Label>
              <Select value={form.function_type} onValueChange={v => setForm(f => ({ ...f, function_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {functionTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div><Label>Date</Label><Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} /></div>
              <div><Label>Start</Label><Input type="time" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} /></div>
              <div><Label>End</Label><Input type="time" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Venue</Label><Input value={form.venue} onChange={e => setForm(f => ({ ...f, venue: e.target.value }))} /></div>
              <div><Label>Location</Label><Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Guest Count</Label><Input type="number" value={form.guest_count} onChange={e => setForm(f => ({ ...f, guest_count: e.target.value }))} /></div>
              <div><Label>Budget (₹)</Label><Input type="number" value={form.estimated_budget} onChange={e => setForm(f => ({ ...f, estimated_budget: e.target.value }))} /></div>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Planning", "Confirmed", "Setup", "In Progress", "Completed"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">{editing ? "Update" : "Add"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}