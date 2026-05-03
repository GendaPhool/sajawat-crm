import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Phone, Mail, MessageSquare, Calendar, ArrowRight, Clock, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import StatusBadge from "../StatusBadge";
import { format } from "date-fns";

export default function LeadDetailPanel({ lead, onClose, onRefresh, onScheduleMeeting, onConvert, onMarkLost, onEdit, users = [] }) {
  const [meetings, setMeetings] = useState([]);
  const [callLogs, setCallLogs] = useState([]);
  const [showCallLog, setShowCallLog] = useState(false);
  const [callForm, setCallForm] = useState({ person_contacted: "", call_date: "", call_notes: "", follow_up_required: false, next_call_date: "" });
  const [saving, setSaving] = useState(false);
  const [confirmConvert, setConfirmConvert] = useState(false);

  useEffect(() => {
    if (!lead) return;
    Promise.all([
      base44.entities.Meeting.filter({ lead_id: lead.id }),
      base44.entities.CallLog.filter({ lead_id: lead.id }),
    ]).then(([m, c]) => {
      setMeetings(m);
      setCallLogs(c);
    });
  }, [lead?.id]);

  const timeline = [
    ...meetings.map(m => ({ ...m, _type: "meeting", _date: new Date(m.meeting_date) })),
    ...callLogs.map(c => ({ ...c, _type: "call", _date: new Date(c.call_date) })),
  ].sort((a, b) => b._date - a._date);

  const handleLogCall = async (e) => {
    e.preventDefault();
    setSaving(true);
    const callDate = callForm.call_date ? new Date(callForm.call_date).toISOString() : new Date().toISOString();
    await base44.entities.CallLog.create({
      ...callForm,
      lead_id: lead.id,
      call_date: callDate,
      person_contacted: callForm.person_contacted || lead.client_name,
    });
    await base44.entities.Lead.update(lead.id, { last_activity_date: new Date().toISOString() });
    setCallForm({ person_contacted: "", call_date: "", call_notes: "", follow_up_required: false, next_call_date: "" });
    setShowCallLog(false);
    setSaving(false);
    const [logs, meets] = await Promise.all([
      base44.entities.CallLog.filter({ lead_id: lead.id }),
      base44.entities.Meeting.filter({ lead_id: lead.id }),
    ]);
    setCallLogs(logs);
    setMeetings(meets);
    onRefresh?.();
  };

  if (!lead) return null;

  const isConverted = lead.lead_status === "Converted to Opportunity" || lead.lead_status === "Won";
  const isLost = lead.lead_status === "Lost";
  const contactOptions = [lead.client_name, ...(users.map(u => u.full_name))].filter(Boolean);

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="p-5 border-b border-border shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold font-display">{lead.client_name}</h2>
            <StatusBadge status={isConverted ? "Converted to Event" : lead.lead_status} className="mt-1" />
          </div>
          {onEdit && (
            <Button size="sm" variant="outline" onClick={() => onEdit(lead)}>Edit</Button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          {lead.phone && <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-3.5 w-3.5" />{lead.phone}</div>}
          {lead.email && <div className="flex items-center gap-2 text-muted-foreground"><Mail className="h-3.5 w-3.5" />{lead.email}</div>}
          {lead.city && <div className="text-muted-foreground">📍 {lead.city}</div>}
          {lead.event_type && <div className="text-muted-foreground">🎉 {lead.event_type}</div>}
          {lead.event_date && <div className="text-muted-foreground">📅 {lead.event_date}</div>}
          {lead.estimated_budget && <div className="text-muted-foreground">💰 ₹{lead.estimated_budget?.toLocaleString("en-IN")}</div>}
          {lead.lead_source && <div className="text-muted-foreground">🔗 {lead.lead_source}</div>}
          {lead.lead_owner && <div className="text-muted-foreground">👤 {lead.lead_owner}</div>}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
          {!isConverted && !isLost && (
            <Button size="sm" className="gap-1.5 bg-green-600 hover:bg-green-700 text-white" onClick={() => setConfirmConvert(true)}>
              <ArrowRight className="h-3.5 w-3.5" /> Convert to Event
            </Button>
          )}
          {isConverted && (
            <div className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
              <ArrowRight className="h-3.5 w-3.5" /> Already converted to Event
            </div>
          )}
          {onScheduleMeeting && (
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => onScheduleMeeting(lead)}>
              <Calendar className="h-3.5 w-3.5" /> Schedule Meeting
            </Button>
          )}
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setShowCallLog(!showCallLog)}>
            <FileText className="h-3.5 w-3.5" /> Log Call
          </Button>
          {lead.phone && (
            <a href={`tel:${lead.phone}`}>
              <Button size="sm" variant="outline" className="gap-1.5"><Phone className="h-3.5 w-3.5" /> Call</Button>
            </a>
          )}
          {lead.email && (
            <a href={`mailto:${lead.email}`}>
              <Button size="sm" variant="outline" className="gap-1.5"><Mail className="h-3.5 w-3.5" /> Email</Button>
            </a>
          )}
          {lead.phone && (
            <a href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline" className="gap-1.5 text-green-600 border-green-300">
                <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
              </Button>
            </a>
          )}
          {!isLost && onMarkLost && (
            <Button size="sm" variant="ghost" className="gap-1.5 text-red-500" onClick={() => onMarkLost(lead)}>
              Mark Lost
            </Button>
          )}
        </div>

        {/* Convert confirmation inline */}
        {confirmConvert && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 space-y-3">
            <p className="text-sm font-medium text-green-900">Convert "{lead.client_name}" to an active Event?</p>
            <p className="text-xs text-green-700">This will create an event record and transfer all activity history.</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmConvert(false)}>Cancel</Button>
              <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => { setConfirmConvert(false); onConvert(lead); }}>Yes, Convert</Button>
            </div>
          </div>
        )}

        {/* Notes */}
        {lead.notes && (
          <div className="rounded-lg bg-secondary/30 p-3 text-sm">
            <p className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Notes</p>
            <p>{lead.notes}</p>
          </div>
        )}

        {/* Inline Log Call Form */}
        {showCallLog && (
          <form onSubmit={handleLogCall} className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2"><FileText className="h-4 w-4" /> Log a Call</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Person Contacted</Label>
                <select
                  value={callForm.person_contacted}
                  onChange={e => setCallForm(f => ({ ...f, person_contacted: e.target.value }))}
                  className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
                >
                  <option value="">Select person...</option>
                  {contactOptions.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <Label>Call Date & Time</Label>
                <Input type="datetime-local" value={callForm.call_date} onChange={e => setCallForm(f => ({ ...f, call_date: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Call Notes</Label>
              <Textarea value={callForm.call_notes} onChange={e => setCallForm(f => ({ ...f, call_notes: e.target.value }))} rows={3} placeholder="What was discussed..." />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="followup" checked={callForm.follow_up_required} onChange={e => setCallForm(f => ({ ...f, follow_up_required: e.target.checked }))} />
              <label htmlFor="followup" className="text-sm">Follow-up required</label>
              {callForm.follow_up_required && (
                <Input type="datetime-local" value={callForm.next_call_date} onChange={e => setCallForm(f => ({ ...f, next_call_date: e.target.value }))} className="ml-2 flex-1" />
              )}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowCallLog(false)}>Cancel</Button>
              <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving..." : "Save Call Log"}</Button>
            </div>
          </form>
        )}

        {/* Timeline */}
        <div className="border-t border-border pt-4">
          <h3 className="text-sm font-semibold mb-3">Activity Timeline ({timeline.length})</h3>
          {timeline.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No activity yet. Schedule a meeting or log a call.</p>
          ) : (
            <div className="space-y-3">
              {timeline.map((item, i) => (
                <div key={i} className="flex gap-3">
                  <div className={`mt-0.5 h-7 w-7 rounded-full flex items-center justify-center shrink-0 ${item._type === "meeting" ? "bg-primary/10" : "bg-amber-100"}`}>
                    {item._type === "meeting" ? <Calendar className="h-3.5 w-3.5 text-primary" /> : <FileText className="h-3.5 w-3.5 text-amber-600" />}
                  </div>
                  <div className="flex-1 rounded-lg bg-secondary/30 p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{item._type === "meeting" ? `${item.meeting_type} Meeting` : `Call with ${item.person_contacted}`}</p>
                      <p className="text-xs text-muted-foreground">{format(item._date, "MMM d, h:mm a")}</p>
                    </div>
                    {item._type === "meeting" && item.meeting_outcome && <StatusBadge status={item.meeting_outcome} className="mt-1" />}
                    {item._type === "meeting" && item.meeting_notes && <p className="text-xs text-muted-foreground mt-1">{item.meeting_notes}</p>}
                    {item._type === "call" && item.call_notes && <p className="text-xs text-muted-foreground mt-1">{item.call_notes}</p>}
                    {item._type === "call" && item.follow_up_required && (
                      <p className="text-xs text-amber-600 mt-1 flex items-center gap-1"><Clock className="h-3 w-3" /> Follow-up required {item.next_call_date ? `by ${item.next_call_date.slice(0, 10)}` : ""}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}