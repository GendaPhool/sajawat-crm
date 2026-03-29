import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const defaultMeeting = {
  lead_id: "", lead_name: "", meeting_type: "Call", meeting_date: "",
  meeting_owner: "", meeting_notes: "", meeting_outcome: "Scheduled", location: ""
};

export default function MeetingFormDialog({ open, onOpenChange, meeting, onSave, leads = [] }) {
  const [form, setForm] = useState(defaultMeeting);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (meeting) {
      setForm({ ...defaultMeeting, ...meeting, meeting_date: meeting.meeting_date ? meeting.meeting_date.slice(0, 16) : "" });
    } else {
      setForm(defaultMeeting);
    }
  }, [meeting, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  const handleLeadSelect = (leadId) => {
    const lead = leads.find(l => l.id === leadId);
    setForm(f => ({ ...f, lead_id: leadId, lead_name: lead?.client_name || f.lead_name }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{meeting?.id ? "Edit Meeting" : "Schedule Meeting"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {leads.length > 0 && (
            <div>
              <Label>Select Lead (optional)</Label>
              <Select value={form.lead_id} onValueChange={handleLeadSelect}>
                <SelectTrigger><SelectValue placeholder="Choose an existing lead..." /></SelectTrigger>
                <SelectContent>
                  {leads.map(l => <SelectItem key={l.id} value={l.id}>{l.client_name} — {l.lead_status}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div>
            <Label>Lead / Client Name *</Label>
            <Input value={form.lead_name} onChange={e => setForm(f => ({ ...f, lead_name: e.target.value }))} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Meeting Type</Label>
              <Select value={form.meeting_type} onValueChange={v => setForm(f => ({ ...f, meeting_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Call", "Video Call", "In-person"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Date & Time *</Label>
              <Input type="datetime-local" value={form.meeting_date} onChange={e => setForm(f => ({ ...f, meeting_date: e.target.value }))} required />
            </div>
          </div>
          <div>
            <Label>Location</Label>
            <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Office / Zoom link / Venue" />
          </div>
          <div>
            <Label>Meeting Owner</Label>
            <Input value={form.meeting_owner} onChange={e => setForm(f => ({ ...f, meeting_owner: e.target.value }))} />
          </div>
          <div>
            <Label>Outcome</Label>
            <Select value={form.meeting_outcome} onValueChange={v => setForm(f => ({ ...f, meeting_outcome: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Scheduled", "Completed - Positive", "Completed - Needs Follow-up", "Completed - Not Interested", "Cancelled", "No Show"].map(o => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea value={form.meeting_notes} onChange={e => setForm(f => ({ ...f, meeting_notes: e.target.value }))} rows={3} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : meeting?.id ? "Update" : "Schedule"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}