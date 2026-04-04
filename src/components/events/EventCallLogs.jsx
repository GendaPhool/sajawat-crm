import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Phone } from "lucide-react";
import VoiceInput from "../VoiceInput";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { format } from "date-fns";

export default function EventCallLogs({ eventId }) {
  const [logs, setLogs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ call_date: "", person_contacted: "", call_notes: "", follow_up_required: false, next_call_date: "" });

  const load = async () => {
    const data = await base44.entities.CallLog.filter({ event_id: eventId });
    setLogs(data);
  };

  useEffect(() => { load(); }, [eventId]);

  const handleSave = async (e) => {
    e.preventDefault();
    await base44.entities.CallLog.create({ ...form, event_id: eventId });
    setShowForm(false);
    setForm({ call_date: "", person_contacted: "", call_notes: "", follow_up_required: false, next_call_date: "" });
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold">Call Logs ({logs.length})</h3>
        <Button size="sm" onClick={() => setShowForm(true)} className="gap-1">
          <Plus className="h-3.5 w-3.5" /> Log Call
        </Button>
      </div>

      <div className="space-y-3">
        {logs.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No call logs recorded</p>}
        {logs.map(log => (
          <div key={log.id} className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                <Phone className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">{log.person_contacted}</p>
                  {log.follow_up_required && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Follow-up</span>}
                </div>
                <p className="text-xs text-muted-foreground">{log.call_date ? format(new Date(log.call_date), "MMM d, yyyy 'at' h:mm a") : ""}</p>
                {log.call_notes && <p className="text-sm text-muted-foreground mt-2">{log.call_notes}</p>}
                {log.next_call_date && <p className="text-xs text-primary mt-1">Next call: {format(new Date(log.next_call_date), "MMM d, yyyy")}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Log Call</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div><Label>Person Contacted *</Label><Input value={form.person_contacted} onChange={e => setForm(f => ({ ...f, person_contacted: e.target.value }))} required /></div>
            <div><Label>Call Date & Time</Label><Input type="datetime-local" value={form.call_date} onChange={e => setForm(f => ({ ...f, call_date: e.target.value }))} /></div>
            <div><Label>Notes</Label><VoiceInput value={form.call_notes} onChange={e => setForm(f => ({ ...f, call_notes: e.target.value }))} rows={3} placeholder="What was discussed..." /></div>
            <div className="flex items-center gap-2">
              <Switch checked={form.follow_up_required} onCheckedChange={v => setForm(f => ({ ...f, follow_up_required: v }))} />
              <Label>Follow-up required</Label>
            </div>
            {form.follow_up_required && (
              <div><Label>Next Call Date</Label><Input type="datetime-local" value={form.next_call_date} onChange={e => setForm(f => ({ ...f, next_call_date: e.target.value }))} /></div>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}