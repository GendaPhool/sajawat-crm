import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ExternalLink } from "lucide-react";

const defaultEvent = {
  event_name: "", client_name: "", client_phone: "", client_email: "",
  bride_name: "", groom_name: "",
  event_location: "", venue: "", start_date: "", end_date: "",
  guest_count: "", event_manager: "", event_status: "Planning",
  total_event_value: "", estimated_cost: "", sales_owner: "", notes: "",
  payment_due_date: "", loss_reason: ""
};
const EVENT_STATUSES = ["Planning", "Confirmed", "In Execution", "Completed", "Lost"];

export default function EventFormDialog({ open, onOpenChange, event, onSave, users = [] }) {
  const [form, setForm] = useState(defaultEvent);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (event) {
      setForm({ ...defaultEvent, ...event, guest_count: event.guest_count || "", total_event_value: event.total_event_value || "", estimated_cost: event.estimated_cost || "" });
    } else {
      setForm(defaultEvent);
    }
  }, [event, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave({
      ...form,
      guest_count: form.guest_count ? Number(form.guest_count) : undefined,
      total_event_value: form.total_event_value ? Number(form.total_event_value) : undefined,
      estimated_cost: form.estimated_cost ? Number(form.estimated_cost) : undefined,
    });
    setSaving(false);
  };

  const mapsUrl = form.venue ? `https://maps.google.com/?q=${encodeURIComponent(form.venue + " " + form.event_location)}` : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">{event ? "Edit Event" : "Create Event"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Event Name *</Label>
              <Input value={form.event_name} onChange={e => setForm(f => ({ ...f, event_name: e.target.value }))} required />
            </div>
            <div>
              <Label>Client Name *</Label>
              <Input value={form.client_name} onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))} required />
            </div>
            <div>
              <Label>Client Phone</Label>
              <Input value={form.client_phone} onChange={e => setForm(f => ({ ...f, client_phone: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <Label>Client Email</Label>
              <Input value={form.client_email} onChange={e => setForm(f => ({ ...f, client_email: e.target.value }))} />
            </div>
            <div>
              <Label>Bride Name</Label>
              <Input value={form.bride_name} onChange={e => setForm(f => ({ ...f, bride_name: e.target.value }))} />
            </div>
            <div>
              <Label>Groom Name</Label>
              <Input value={form.groom_name} onChange={e => setForm(f => ({ ...f, groom_name: e.target.value }))} />
            </div>
            <div>
              <Label>City / Location</Label>
              <Input value={form.event_location} onChange={e => setForm(f => ({ ...f, event_location: e.target.value }))} />
            </div>
            <div>
              <Label>Venue</Label>
              <div className="relative">
                <Input value={form.venue} onChange={e => setForm(f => ({ ...f, venue: e.target.value }))} placeholder="Venue name..." />
                {mapsUrl && (
                  <a href={mapsUrl} target="_blank" rel="noreferrer" className="absolute right-2 top-1/2 -translate-y-1/2 text-primary hover:text-primary/70">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
            <div>
              <Label>Start Date *</Label>
              <Input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} required />
            </div>
            <div>
              <Label>End Date</Label>
              <Input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
            </div>
            <div>
              <Label>Guest Count</Label>
              <Input type="number" value={form.guest_count} onChange={e => setForm(f => ({ ...f, guest_count: e.target.value }))} />
            </div>
            <div>
              <Label>Event Status</Label>
              <Select value={form.event_status} onValueChange={v => setForm(f => ({ ...f, event_status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EVENT_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {form.event_status === "Lost" && (
              <div className="col-span-2">
                <Label>Loss Reason</Label>
                <Input value={form.loss_reason} onChange={e => setForm(f => ({ ...f, loss_reason: e.target.value }))} placeholder="Why was this event lost?" />
              </div>
            )}
            <div>
              <Label>Total Event Value (₹)</Label>
              <Input type="number" value={form.total_event_value} onChange={e => setForm(f => ({ ...f, total_event_value: e.target.value }))} />
            </div>
            <div>
              <Label>Estimated Cost (₹)</Label>
              <Input type="number" value={form.estimated_cost} onChange={e => setForm(f => ({ ...f, estimated_cost: e.target.value }))} />
            </div>
            <div>
              <Label>Payment Due Date</Label>
              <Input type="date" value={form.payment_due_date} onChange={e => setForm(f => ({ ...f, payment_due_date: e.target.value }))} />
            </div>
            <div>
              <Label>Event Manager</Label>
              {users.length > 0 ? (
                <Select value={form.event_manager} onValueChange={v => setForm(f => ({ ...f, event_manager: v }))}>
                  <SelectTrigger><SelectValue placeholder="Assign manager" /></SelectTrigger>
                  <SelectContent>
                    {users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input value={form.event_manager} onChange={e => setForm(f => ({ ...f, event_manager: e.target.value }))} />
              )}
            </div>
            <div>
              <Label>Sales Owner</Label>
              {users.length > 0 ? (
                <Select value={form.sales_owner} onValueChange={v => setForm(f => ({ ...f, sales_owner: v }))}>
                  <SelectTrigger><SelectValue placeholder="Assign sales owner" /></SelectTrigger>
                  <SelectContent>
                    {users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input value={form.sales_owner} onChange={e => setForm(f => ({ ...f, sales_owner: e.target.value }))} />
              )}
            </div>
            <div className="col-span-2">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : event ? "Update" : "Create"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}