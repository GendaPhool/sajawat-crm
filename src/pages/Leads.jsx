import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Phone, Calendar, ArrowRight, X, Mail, MessageSquare, FileText, Clock, Filter, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import LeadFormDialog from "../components/leads/LeadFormDialog";
import MeetingFormDialog from "../components/meetings/MeetingFormDialog";
import LostLeadAnalysis from "../components/leads/LostLeadAnalysis";
import MobileFullPage from "../components/MobileFullPage";
import { Users } from "lucide-react";
import CurrencyDisplay from "../components/CurrencyDisplay";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";

const LOSS_REASONS = [
  "Budget too high", "Went with competitor", "Postponed event", "Cancelled event",
  "No response", "Outside service area", "Package mismatch", "Other"
];

const STATUS_LABELS = {
  "Fresh": "Fresh",
  "Follow Up": "Follow Up",
  "Converted to Opportunity": "Converted to Event",
  "Won": "Won",
  "Lost": "Lost",
};

function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", destructive = false, onConfirm, onCancel, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div className="bg-card border border-border rounded-xl p-6 max-w-sm w-full mx-4 shadow-xl">
        <h3 className="text-base font-semibold mb-1">{title}</h3>
        <p className="text-sm text-muted-foreground mb-4">{message}</p>
        {children}
        <div className="flex gap-2 justify-end mt-4">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}

function LeadCard({ lead, selected, onClick }) {
  const isConverted = lead.lead_status === "Converted to Opportunity" || lead.lead_status === "Won";
  return (
    <div
      onClick={onClick}
      className={`cursor-pointer rounded-xl border p-4 transition-all hover:shadow-sm ${selected ? "border-primary bg-primary/5 shadow-sm" : "border-border bg-card hover:border-primary/40"}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{lead.client_name}</p>
          <p className="text-xs text-muted-foreground truncate">{lead.event_type || "—"}{lead.city ? ` · ${lead.city}` : ""}</p>
        </div>
        <StatusBadge status={isConverted ? "Converted to Event" : lead.lead_status} />
      </div>
      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
        {lead.estimated_budget && <span>💰 <CurrencyDisplay amount={lead.estimated_budget} /></span>}
        {lead.event_date && <span>📅 {lead.event_date}</span>}
        {lead.lead_owner && <span>👤 {lead.lead_owner}</span>}
      </div>
    </div>
  );
}

function LeadDetailPane({ lead, onClose, onEdit, onConvert, onMarkLost, onRefresh, onDelete, users }) {
  const [meetings, setMeetings] = useState([]);
  const [callLogs, setCallLogs] = useState([]);
  const [showCallLog, setShowCallLog] = useState(false);
  const [callForm, setCallForm] = useState({ person_contacted: "", call_date: "", call_notes: "", follow_up_required: false, next_call_date: "" });
  const [saving, setSaving] = useState(false);
  const [confirmConvert, setConfirmConvert] = useState(false);

  useEffect(() => {
    if (!lead) return;
    setShowCallLog(false);
    Promise.all([
      base44.entities.Meeting.filter({ lead_id: lead.id }),
      base44.entities.CallLog.filter({ lead_id: lead.id }),
    ]).then(([m, c]) => { setMeetings(m); setCallLogs(c); });
  }, [lead?.id]);

  const handleLogCall = async (e) => {
    e.preventDefault();
    setSaving(true);
    await base44.entities.CallLog.create({
      ...callForm,
      lead_id: lead.id,
      call_date: callForm.call_date ? new Date(callForm.call_date).toISOString() : new Date().toISOString(),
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

  if (!lead) return (
    <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
      <div className="text-center">
        <Users className="h-10 w-10 mx-auto mb-3 opacity-20" />
        <p>Select a lead to view details</p>
      </div>
    </div>
  );

  const isConverted = lead.lead_status === "Converted to Opportunity" || lead.lead_status === "Won";
  const isLost = lead.lead_status === "Lost";
  const timeline = [
    ...meetings.map(m => ({ ...m, _type: "meeting", _date: new Date(m.meeting_date) })),
    ...callLogs.map(c => ({ ...c, _type: "call", _date: new Date(c.call_date) })),
  ].sort((a, b) => b._date - a._date);

  const contactOptions = [lead.client_name, ...users.map(u => u.full_name)].filter(Boolean);

  return (
    <div className="flex-1 flex flex-col overflow-hidden border-l border-border bg-card">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-semibold text-base">{lead.client_name}</h2>
            <StatusBadge status={isConverted ? "Converted to Event" : lead.lead_status} />
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{lead.event_type || "—"}{lead.city ? ` · ${lead.city}` : ""}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button size="sm" variant="ghost" onClick={() => onEdit(lead)}>Edit</Button>
          {onDelete && <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => onDelete(lead)}><Trash2 className="h-3.5 w-3.5" /></Button>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-2 text-sm">
          {lead.phone && <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-3.5 w-3.5 shrink-0" />{lead.phone}</div>}
          {lead.email && <div className="flex items-center gap-2 text-muted-foreground truncate"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{lead.email}</span></div>}
          {lead.event_date && <div className="text-muted-foreground">📅 {lead.event_date}</div>}
          {lead.estimated_budget && <div className="text-muted-foreground">💰 <CurrencyDisplay amount={lead.estimated_budget} /></div>}
          {lead.lead_source && <div className="text-muted-foreground">🔗 {lead.lead_source}</div>}
          {lead.lead_owner && <div className="text-muted-foreground">👤 {lead.lead_owner}</div>}
          {lead.guest_count && <div className="text-muted-foreground">👥 {lead.guest_count} guests</div>}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-border">
          {!isConverted && !isLost && (
            <Button size="sm" className="gap-1.5 bg-green-600 hover:bg-green-700 text-white" onClick={() => setConfirmConvert(true)}>
              <ArrowRight className="h-3.5 w-3.5" /> Convert to Event
            </Button>
          )}
          {isConverted && (
            <div className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
              <ArrowRight className="h-3.5 w-3.5" /> Converted to Event
            </div>
          )}
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { /* schedule meeting from parent */ onMarkLost && document.dispatchEvent(new CustomEvent('scheduleMeeting', { detail: lead })); }}>
            <Calendar className="h-3.5 w-3.5" /> Schedule Meeting
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setShowCallLog(!showCallLog)}>
            <FileText className="h-3.5 w-3.5" /> Log Call
          </Button>
          {lead.phone && <a href={`tel:${lead.phone}`}><Button size="sm" variant="outline" className="gap-1.5"><Phone className="h-3.5 w-3.5" /> Call</Button></a>}
          {lead.phone && (
            <a href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline" className="gap-1.5 text-green-600 border-green-300"><MessageSquare className="h-3.5 w-3.5" /> WhatsApp</Button>
            </a>
          )}
          {!isLost && (
            <Button size="sm" variant="ghost" className="gap-1.5 text-red-500" onClick={() => onMarkLost(lead)}>Mark Lost</Button>
          )}
        </div>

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
            <h3 className="text-sm font-semibold">Log a Call</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Person Contacted</Label>
                <select value={callForm.person_contacted} onChange={e => setCallForm(f => ({ ...f, person_contacted: e.target.value }))} className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background">
                  <option value="">Select person...</option>
                  {contactOptions.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <Label>Date & Time</Label>
                <Input type="datetime-local" value={callForm.call_date} onChange={e => setCallForm(f => ({ ...f, call_date: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={callForm.call_notes} onChange={e => setCallForm(f => ({ ...f, call_notes: e.target.value }))} rows={2} placeholder="What was discussed..." />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="followup" checked={callForm.follow_up_required} onChange={e => setCallForm(f => ({ ...f, follow_up_required: e.target.checked }))} />
              <label htmlFor="followup" className="text-sm">Follow-up required</label>
              {callForm.follow_up_required && <Input type="datetime-local" value={callForm.next_call_date} onChange={e => setCallForm(f => ({ ...f, next_call_date: e.target.value }))} className="ml-2 flex-1" />}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowCallLog(false)}>Cancel</Button>
              <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
            </div>
          </form>
        )}

        {/* Timeline */}
        <div className="border-t border-border pt-4">
          <h3 className="text-sm font-semibold mb-3">Activity ({timeline.length})</h3>
          {timeline.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No activity yet.</p>
          ) : (
            <div className="space-y-3">
              {timeline.map((item, i) => (
                <div key={i} className="flex gap-3">
                  <div className={`mt-0.5 h-7 w-7 rounded-full flex items-center justify-center shrink-0 ${item._type === "meeting" ? "bg-primary/10" : "bg-amber-100"}`}>
                    {item._type === "meeting" ? <Calendar className="h-3.5 w-3.5 text-primary" /> : <FileText className="h-3.5 w-3.5 text-amber-600" />}
                  </div>
                  <div className="flex-1 rounded-lg bg-secondary/30 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="font-medium">{item._type === "meeting" ? `${item.meeting_type} Meeting` : `Call with ${item.person_contacted}`}</p>
                      <p className="text-xs text-muted-foreground">{format(item._date, "MMM d, h:mm a")}</p>
                    </div>
                    {item._type === "meeting" && item.meeting_outcome && <StatusBadge status={item.meeting_outcome} className="mt-1" />}
                    {(item.meeting_notes || item.call_notes) && <p className="text-xs text-muted-foreground mt-1">{item.meeting_notes || item.call_notes}</p>}
                    {item._type === "call" && item.follow_up_required && (
                      <p className="text-xs text-amber-600 mt-1 flex items-center gap-1"><Clock className="h-3 w-3" /> Follow-up {item.next_call_date ? `by ${item.next_call_date.slice(0, 10)}` : "required"}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Convert confirmation */}
      <ConfirmDialog
        open={confirmConvert}
        title="Convert Lead to Event"
        message={`Convert "${lead.client_name}" to an active event? This will create an event record and transfer all activity history.`}
        confirmLabel="Convert to Event"
        onConfirm={() => { setConfirmConvert(false); onConvert(lead); }}
        onCancel={() => setConfirmConvert(false)}
      />
    </div>
  );
}

export default function Leads() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [showMeeting, setShowMeeting] = useState(false);
  const [meetingLead, setMeetingLead] = useState(null);
  const [markingLost, setMarkingLost] = useState(null);
  const [lossReason, setLossReason] = useState("");

  const loadLeads = async () => {
    const [data, userData] = await Promise.all([
      base44.entities.Lead.list("-created_date", 200).catch(() => []),
      base44.entities.User.list().catch(() => []),
    ]);
    setLeads(data);
    setUsers(userData);
    setLoading(false);
  };

  useEffect(() => {
    loadLeads();
    const handler = (e) => { setMeetingLead(e.detail); setShowMeeting(true); };
    document.addEventListener("scheduleMeeting", handler);
    return () => document.removeEventListener("scheduleMeeting", handler);
  }, []);

  const lostLeads = leads.filter(l => l.lead_status === "Lost");

  // Active leads filtered by type+source+search (no status) for tab counts
  const activeLeadsBase = leads.filter(l => {
    if (l.lead_status === "Lost") return false;
    const matchSearch = !search || l.client_name?.toLowerCase().includes(search.toLowerCase()) || l.phone?.includes(search) || l.city?.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "all" || l.event_type === typeFilter;
    const matchSource = sourceFilter === "all" || l.lead_source === sourceFilter;
    return matchSearch && matchType && matchSource;
  });

  const filtered = activeLeadsBase.filter(l => {
    const matchStatus = statusFilter === "all" || l.lead_status === statusFilter;
    return matchStatus;
  });

  const pipelineTabCount = activeLeadsBase.length;
  const lostTabCount = leads.filter(l => {
    if (l.lead_status !== "Lost") return false;
    const matchType = typeFilter === "all" || l.event_type === typeFilter;
    const matchSource = sourceFilter === "all" || l.lead_source === sourceFilter;
    return matchType && matchSource;
  }).length;

  const handleSave = async (data) => {
    if (editingLead) {
      await base44.entities.Lead.update(editingLead.id, data);
      if (selectedLead?.id === editingLead.id) setSelectedLead({ ...selectedLead, ...data });
    } else {
      const newLead = await base44.entities.Lead.create(data);
      // Auto-create customer if not exists
      if (data.client_name && data.phone) {
        const existing = await base44.entities.Customer.filter({ phone: data.phone }).catch(() => []);
        if (existing.length === 0) {
          await base44.entities.Customer.create({
            client_name: data.client_name,
            phone: data.phone,
            email: data.email || "",
            city: data.city || "",
            lead_id: newLead.id,
          });
        }
      }
    }
    setShowForm(false);
    setEditingLead(null);
    loadLeads();
  };

  const handleConvert = async (lead) => {
    const event = await base44.entities.Event.create({
      event_name: `${lead.client_name} - ${lead.event_type || "Event"}`,
      client_name: lead.client_name,
      client_phone: lead.phone,
      client_email: lead.email,
      lead_id: lead.id,
      start_date: lead.event_date || new Date().toISOString().slice(0, 10),
      guest_count: lead.guest_count,
      total_event_value: lead.estimated_budget,
      event_status: "Planning",
    });
    const [callLogs, meetings] = await Promise.all([
      base44.entities.CallLog.filter({ lead_id: lead.id }),
      base44.entities.Meeting.filter({ lead_id: lead.id }),
    ]);
    await Promise.all([
      ...callLogs.map(c => base44.entities.CallLog.create({ ...c, id: undefined, event_id: event.id })),
      ...meetings.map(m => base44.entities.Meeting.create({ ...m, id: undefined, event_id: event.id })),
    ]);
    await base44.entities.Lead.update(lead.id, { lead_status: "Converted to Opportunity" });
    setSelectedLead(null);
    loadLeads();
    navigate(`/events/${event.id}`);
  };

  const handleMarkLost = async () => {
    if (!markingLost || !lossReason) return;
    await base44.entities.Lead.update(markingLost.id, { lead_status: "Lost", loss_reason: lossReason });
    setMarkingLost(null);
    setLossReason("");
    if (selectedLead?.id === markingLost.id) setSelectedLead(null);
    loadLeads();
  };

  const handleSaveMeeting = async (data) => {
    await base44.entities.Meeting.create({ ...data, lead_id: meetingLead?.id, lead_name: meetingLead?.client_name || data.lead_name });
    await base44.entities.Lead.update(meetingLead.id, { last_activity_date: new Date().toISOString() });
    setShowMeeting(false);
    setMeetingLead(null);
    loadLeads();
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  const activeLeads = leads.filter(l => l.lead_status !== "Lost");

  return (
    <div className="h-full flex flex-col -m-4 md:-m-6 lg:-m-8">
      {/* Top bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 md:px-6 py-3 border-b border-border bg-background shrink-0">
        <div>
          <h1 className="text-xl font-bold tracking-tight font-display">Leads</h1>
          <p className="text-xs text-muted-foreground">{activeLeads.length} active · {lostLeads.length} lost</p>
        </div>
        <Button onClick={() => { setEditingLead(null); setShowForm(true); }} className="gap-2 sm:w-auto w-full" size="sm">
          <Plus className="h-4 w-4" /> Add Lead
        </Button>
      </div>

      <Tabs defaultValue="pipeline" className="flex-1 flex flex-col overflow-hidden">
        {/* Tab header + filters inline */}
        <div className="flex flex-wrap items-center gap-2 px-4 md:px-6 py-2 border-b border-border bg-background shrink-0">
          <TabsList className="bg-secondary/50 shrink-0">
            <TabsTrigger value="pipeline">Pipeline ({pipelineTabCount})</TabsTrigger>
            <TabsTrigger value="lost">Lost ({lostTabCount})</TabsTrigger>
          </TabsList>
          <div className="flex flex-wrap gap-2 ml-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-8 text-xs w-40" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 text-xs w-auto min-w-[110px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Fresh">Fresh</SelectItem>
                <SelectItem value="Follow Up">Follow Up</SelectItem>
                <SelectItem value="Converted to Opportunity">Converted to Event</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-8 text-xs w-auto min-w-[110px]"><SelectValue placeholder="Event Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Event Types</SelectItem>
                {["Wedding", "Destination Wedding", "Engagement", "Reception", "Corporate Event", "Birthday", "Anniversary", "Other"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="h-8 text-xs w-auto min-w-[100px]"><SelectValue placeholder="Source" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                {["Meta Ads", "Instagram", "Website", "Referral", "Walk-in", "Manual Entry"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <TabsContent value="pipeline" className="flex-1 flex flex-col overflow-hidden mt-0">
          {/* Side-by-side pane */}
          {filtered.length === 0 ? (
            <div className="flex-1 flex items-center justify-center px-6">
              <EmptyState icon={Users} title="No leads found" description="Add your first lead to get started" action={<Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4 mr-2" />Add Lead</Button>} />
            </div>
          ) : (
            <div className="flex-1 flex overflow-hidden">
              {/* Lead grid */}
              <div className={`flex flex-col overflow-hidden ${selectedLead ? "md:w-[55%] lg:w-[50%] md:shrink-0" : "flex-1"} flex-1 md:flex-none`}>
                <div className="flex-1 overflow-y-auto px-4 md:px-6 py-3 pb-6">
                  <div className={`grid gap-3 ${selectedLead ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"}`}>
                    {filtered.map(lead => (
                      <LeadCard
                        key={lead.id}
                        lead={lead}
                        selected={selectedLead?.id === lead.id}
                        onClick={() => setSelectedLead(selectedLead?.id === lead.id ? null : lead)}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Detail pane — desktop only */}
              {selectedLead && (
                <div className="hidden md:flex flex-1 overflow-hidden">
                  <LeadDetailPane
                    lead={selectedLead}
                    onClose={() => setSelectedLead(null)}
                    onEdit={(l) => { setEditingLead(l); setShowForm(true); }}
                    onScheduleMeeting={(l) => { setMeetingLead(l); setShowMeeting(true); }}
                    onConvert={handleConvert}
                    onMarkLost={(l) => { setMarkingLost(l); setLossReason(""); }}
                    onRefresh={loadLeads}
                    onDelete={async (l) => { await base44.entities.Lead.delete(l.id); setSelectedLead(null); loadLeads(); }}
                    users={users}
                  />
                </div>
              )}
            </div>
          )}

        </TabsContent>

        <TabsContent value="lost" className="flex-1 flex flex-col overflow-hidden mt-0">
          <LostLeadAnalysis leads={lostLeads} users={users} onRefresh={loadLeads} />
        </TabsContent>
      </Tabs>

      {/* Mark Lost Dialog */}
      <ConfirmDialog
        open={!!markingLost}
        title="Mark Lead as Lost"
        message={`Mark "${markingLost?.client_name}" as lost?`}
        confirmLabel="Mark Lost"
        destructive
        onConfirm={handleMarkLost}
        onCancel={() => setMarkingLost(null)}
      >
        <div>
          <label className="text-sm font-medium mb-2 block">Reason *</label>
          <select value={lossReason} onChange={e => setLossReason(e.target.value)} className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background">
            <option value="">Select a reason...</option>
            {LOSS_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </ConfirmDialog>

      {/* Mobile full-page detail — outside Tabs to avoid overflow-hidden clipping */}
      <MobileFullPage open={!!selectedLead} onClose={() => setSelectedLead(null)}>
        <LeadDetailPane
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          onEdit={(l) => { setSelectedLead(null); setEditingLead(l); setShowForm(true); }}
          onScheduleMeeting={(l) => { setMeetingLead(l); setShowMeeting(true); }}
          onConvert={handleConvert}
          onMarkLost={(l) => { setMarkingLost(l); setLossReason(""); }}
          onRefresh={loadLeads}
          onDelete={async (l) => { await base44.entities.Lead.delete(l.id); setSelectedLead(null); loadLeads(); }}
          users={users}
        />
      </MobileFullPage>

      <LeadFormDialog open={showForm} onOpenChange={setShowForm} lead={editingLead} onSave={handleSave} users={users} />
      <MeetingFormDialog
        open={showMeeting}
        onOpenChange={setShowMeeting}
        meeting={meetingLead ? { lead_name: meetingLead.client_name, lead_id: meetingLead.id } : null}
        onSave={handleSaveMeeting}
        leads={leads.filter(l => l.lead_status !== "Lost")}
        users={users}
      />
    </div>
  );
}