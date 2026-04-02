import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const minutes = ["00", "15", "30", "45"];

const defaultMeeting = {
  lead_id: "", lead_name: "", meeting_type: "Call", meeting_date: "",
  meeting_end_date: "", start_time: "10:00", end_time: "11:00",
  meeting_owner: "", meeting_notes: "", meeting_outcome: "Scheduled", location: ""
};

export default function MeetingFormDialog({ open, onOpenChange, meeting, onSave, leads = [], events = [], users = [] }) {
  const [form, setForm] = useState(defaultMeeting);
  const [leadSearch, setLeadSearch] = useState("");
  const [showLeadDropdown, setShowLeadDropdown] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (meeting) {
      const dt = meeting.meeting_date ? new Date(meeting.meeting_date) : null;
      setForm({
        ...defaultMeeting, ...meeting,
        meeting_date: dt ? dt.toISOString().slice(0, 10) : "",
        start_time: dt ? `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}` : "10:00",
      });
      setLeadSearch(meeting.lead_name || "");
    } else {
      setForm(defaultMeeting);
      setLeadSearch("");
    }
  }, [meeting, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const [h, m] = form.start_time.split(":");
    const dateObj = new Date(`${form.meeting_date}T${form.start_time}:00`);
    await onSave({ ...form, meeting_date: dateObj.toISOString() });
    setSaving(false);
  };

  // Combine leads and events into a single searchable list
  const allContacts = [
    ...leads.map(l => ({ id: l.id, name: l.client_name, type: "lead", sub: l.lead_status })),
    ...events.map(e => ({ id: e.id, name: e.client_name, type: "event", sub: e.event_name, event_id: e.id })),
  ];
  const filteredContacts = allContacts.filter(c => c.name?.toLowerCase().includes(leadSearch.toLowerCase()) || c.sub?.toLowerCase().includes(leadSearch.toLowerCase()));

  const handleLeadSelect = (contact) => {
    setForm(f => ({ ...f, lead_id: contact.type === "lead" ? contact.id : "", event_id: contact.type === "event" ? contact.id : f.event_id, lead_name: contact.name }));
    setLeadSearch(contact.name);
    setShowLeadDropdown(false);
  };

  const endDateDefault = form.meeting_date;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">{meeting?.id ? "Edit Meeting" : "Schedule Meeting"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Lead search */}
          <div className="relative">
            <Label>Lead / Client *</Label>
            <Input
              value={leadSearch}
              onChange={e => { setLeadSearch(e.target.value); setForm(f => ({ ...f, lead_name: e.target.value })); setShowLeadDropdown(true); }}
              onFocus={() => setShowLeadDropdown(true)}
              placeholder="Type to search leads..."
            />
            {showLeadDropdown && leadSearch && filteredContacts.length > 0 && (
              <div className="absolute z-50 w-full mt-1 rounded-lg border border-border bg-popover shadow-lg max-h-48 overflow-y-auto">
                {filteredContacts.slice(0, 10).map((c, i) => (
                  <button key={i} type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-secondary flex items-center justify-between"
                    onClick={() => handleLeadSelect(c)}>
                    <span>{c.name}</span>
                    <span className="text-xs text-muted-foreground">{c.type === "event" ? `🎉 ${c.sub}` : c.sub}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <Label>Meeting Type</Label>
            <Select value={form.meeting_type} onValueChange={v => setForm(f => ({ ...f, meeting_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["Call", "Video Call", "In-person"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Date & Time Selectors */}
          <div>
            <Label>Start Date *</Label>
            <Input type="date" value={form.meeting_date} onChange={e => setForm(f => ({ ...f, meeting_date: e.target.value, meeting_end_date: e.target.value }))} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Start Time</Label>
              <Select value={form.start_time} onValueChange={v => setForm(f => ({ ...f, start_time: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-48">
                  {hours.flatMap(h => minutes.map(m => `${h}:${m}`)).map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>End Time</Label>
              <Select value={form.end_time} onValueChange={v => setForm(f => ({ ...f, end_time: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-48">
                  {hours.flatMap(h => minutes.map(m => `${h}:${m}`)).map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>End Date (if different)</Label>
            <Input type="date" value={form.meeting_end_date || form.meeting_date} onChange={e => setForm(f => ({ ...f, meeting_end_date: e.target.value }))} />
          </div>

          <div>
            <Label>Location / Link</Label>
            <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Office / Zoom link / Google Meet URL" />
          </div>
          <div>
            <Label>Meeting Owner</Label>
            {users.length > 0 ? (
              <Select value={form.meeting_owner} onValueChange={v => setForm(f => ({ ...f, meeting_owner: v }))}>
                <SelectTrigger><SelectValue placeholder="Assign owner" /></SelectTrigger>
                <SelectContent>
                  {users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            ) : (
              <Input value={form.meeting_owner} onChange={e => setForm(f => ({ ...f, meeting_owner: e.target.value }))} />
            )}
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