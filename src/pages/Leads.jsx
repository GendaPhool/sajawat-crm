import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Phone, Mail, MessageSquare, Calendar, ArrowRight, FileText, Clock, X, LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBadge from "../components/StatusBadge";
import LeadFormDialog from "../components/leads/LeadFormDialog";
import LeadKanban from "../components/leads/LeadKanban";
import MeetingFormDialog from "../components/meetings/MeetingFormDialog";
import LostLeadAnalysis from "../components/leads/LostLeadAnalysis";
import CurrencyDisplay from "../components/CurrencyDisplay";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { Users } from "lucide-react";

const STATUSES = ["Fresh", "Converted to Opportunity", "Follow Up", "Won", "Lost"];
const LOSS_REASONS = [
  "Budget too high", "Went with competitor", "Postponed event", "Cancelled event",
  "No response", "Outside service area", "Package mismatch", "Other"
];

function LeadDetailSidebar({ lead, users, onClose, onRefresh, onScheduleMeeting, onConvert, onMarkLost, onEdit }) {
  const [meetings, setMeetings] = useState([]);
  const [callLogs, setCallLogs] = useState([]);
  const [showCallLog, setShowCallLog] = useState(false);
  const [callForm, setCallForm] = useState({ person_contacted: "", call_date: "", call_notes: "", follow_up_required: false, next_call_date: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!lead) return;
    setShowCallLog(false);
    Promise.all([
      base44.entities.Meeting.filter({ lead_id: lead.id }),
      base44.entities.CallLog.filter({ lead_id: lead.id }),
    ]).then(([m, c]) => { setMeetings(m); setCallLogs(c); });
  }, [lead]);

  const timeline = [
    ...meetings.map(m => ({ ...m, _type: "meeting", _date: new Date(m.meeting_date) })),
    ...callLogs.map(c => ({ ...c, _type: "call", _date: new Date(c.call_date) })),
  ].sort((a, b) => b._date - a._date);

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

  if (!lead) return null;
  const contactOptions = [lead.client_name, ...(users.map(u => u.full_name))].filter(Boolean);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-card">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-bold font-display truncate">{lead.client_name}</h2>
            <StatusBadge status={lead.lead_status} />
          </div>
          <p className="text-xs text-muted-foreground">{lead.event_type}{lead.city ? ` · ${lead.city}` : ""}</p>
        </div>
        <button onClick={onClose} className="p-1 rounded hover:bg-secondary shrink-0 ml-2">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Contact Info */}
        <div className="grid grid-cols-1 gap-1.5 text-sm">
          {lead.phone && (
            <div className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <a href={`tel:${lead.phone}`} className="text-primary hover:underline">{lead.phone}</a>
            </div>
          )}
          {lead.email && (
            <div className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <a href={`mailto:${lead.email}`} className="text-primary hover:underline truncate">{lead.email}</a>
            </div>
          )}
          {lead.event_date && <p className="text-xs text-muted-foreground">📅 Event: {lead.event_date}</p>}
          {lead.estimated_budget > 0 && <p className="text-xs text-muted-foreground">💰 <CurrencyDisplay amount={lead.estimated_budget} /></p>}
          {lead.lead_source && <p className="text-xs text-muted-foreground">🔗 {lead.lead_source}</p>}
          {lead.lead_owner && <p className="text-xs text-muted-foreground">👤 {lead.lead_owner}</p>}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-1.5">
          {lead.lead_status !== "Lost" && (
            <Button size="sm" className="gap-1 bg-green-600 hover:bg-green-700 text-white text-xs" onClick={() => onConvert(lead)}>
              <ArrowRight className="h-3 w-3" /> Convert
            </Button>
          )}
          <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => onScheduleMeeting(lead)}>
            <Calendar className="h-3 w-3" /> Meeting
          </Button>
          <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => setShowCallLog(!showCallLog)}>
            <FileText className="h-3 w-3" /> Log Call
          </Button>
          {lead.phone && (
            <a href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline" className="gap-1 text-xs text-green-600 border-green-300">
                <MessageSquare className="h-3 w-3" /> WA
              </Button>
            </a>
          )}
          <Button size="sm" variant="outline" className="text-xs" onClick={() => onEdit(lead)}>Edit</Button>
          {lead.lead_status !== "Lost" && (
            <Button size="sm" variant="ghost" className="text-xs text-red-500" onClick={() => onMarkLost(lead)}>Lost</Button>
          )}
        </div>

        {/* Notes */}
        {lead.notes && (
          <div className="rounded-lg bg-secondary/30 p-3 text-sm">
            <p className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Notes</p>
            <p className="text-sm leading-relaxed">{lead.notes}</p>
          </div>
        )}

        {/* Inline Log Call Form */}
        {showCallLog && (
          <form onSubmit={handleLogCall} className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-3">
            <h3 className="text-sm font-semibold">Log a Call</h3>
            <div className="grid grid-cols-1 gap-2">
              <div>
                <Label className="text-xs">Person Contacted</Label>
                <select value={callForm.person_contacted} onChange={e => setCallForm(f => ({ ...f, person_contacted: e.target.value }))}
                  className="w-full border border-input rounded-md px-2 py-1.5 text-sm bg-background">
                  <option value="">Select...</option>
                  {contactOptions.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <Label className="text-xs">Date & Time</Label>
                <Input type="datetime-local" value={callForm.call_date} onChange={e => setCallForm(f => ({ ...f, call_date: e.target.value }))} className="h-8 text-xs" />
              </div>
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Textarea value={callForm.call_notes} onChange={e => setCallForm(f => ({ ...f, call_notes: e.target.value }))} rows={2} placeholder="What was discussed..." className="text-sm" />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="followup" checked={callForm.follow_up_required} onChange={e => setCallForm(f => ({ ...f, follow_up_required: e.target.checked }))} />
              <label htmlFor="followup" className="text-xs">Follow-up required</label>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" className="text-xs" onClick={() => setShowCallLog(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="text-xs" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
            </div>
          </form>
        )}

        {/* Timeline */}
        <div className="border-t border-border pt-3">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Activity ({timeline.length})</h3>
          {timeline.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">No activity yet.</p>
          ) : (
            <div className="space-y-2">
              {timeline.map((item, i) => (
                <div key={i} className="flex gap-2">
                  <div className={`mt-0.5 h-6 w-6 rounded-full flex items-center justify-center shrink-0 ${item._type === "meeting" ? "bg-primary/10" : "bg-amber-100"}`}>
                    {item._type === "meeting" ? <Calendar className="h-3 w-3 text-primary" /> : <FileText className="h-3 w-3 text-amber-600" />}
                  </div>
                  <div className="flex-1 rounded-lg bg-secondary/30 p-2 text-xs">
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-medium">{item._type === "meeting" ? `${item.meeting_type}` : `Call – ${item.person_contacted}`}</p>
                      <p className="text-muted-foreground shrink-0">{format(item._date, "MMM d")}</p>
                    </div>
                    {item._type === "meeting" && item.meeting_outcome && <StatusBadge status={item.meeting_outcome} className="mt-1" />}
                    {(item.meeting_notes || item.call_notes) && <p className="text-muted-foreground mt-0.5 line-clamp-2">{item.meeting_notes || item.call_notes}</p>}
                    {item._type === "call" && item.follow_up_required && (
                      <p className="text-amber-600 mt-0.5 flex items-center gap-1"><Clock className="h-2.5 w-2.5" /> Follow-up needed</p>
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

export default function Leads() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("list");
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
      base44.entities.Lead.list("-created_date", 300).catch(() => []),
      base44.entities.User.list().catch(() => []),
    ]);
    setLeads(data);
    setUsers(userData);
    setLoading(false);
  };

  useEffect(() => { loadLeads(); }, []);

  const filtered = leads.filter(l => {
    if (statusFilter === "active") return l.lead_status !== "Lost";
    const matchSearch = !search || l.client_name?.toLowerCase().includes(search.toLowerCase()) || l.phone?.includes(search) || l.city?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || l.lead_status === statusFilter;
    const matchType = typeFilter === "all" || l.event_type === typeFilter;
    const matchSource = sourceFilter === "all" || l.lead_source === sourceFilter;
    return matchSearch && matchStatus && matchType && matchSource;
  });

  const handleSave = async (data) => {
    if (editingLead) {
      await base44.entities.Lead.update(editingLead.id, data);
    } else {
      await base44.entities.Lead.create(data);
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
    setSelectedLead(null);
    loadLeads();
  };

  const handleScheduleMeeting = (lead) => {
    setMeetingLead(lead);
    setSelectedLead(null);
    setShowMeeting(true);
  };

  const handleSaveMeeting = async (data) => {
    await base44.entities.Meeting.create({ ...data, lead_id: meetingLead?.id, lead_name: meetingLead?.client_name || data.lead_name });
    await base44.entities.Lead.update(meetingLead.id, { lead_status: "Converted to Opportunity", last_activity_date: new Date().toISOString() });
    setShowMeeting(false);
    setMeetingLead(null);
    loadLeads();
  };

  const activeLeads = leads.filter(l => l.lead_status !== "Lost");
  const lostLeads = leads.filter(l => l.lead_status === "Lost");

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-4 md:-m-6 lg:-m-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card shrink-0 gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <h1 className="text-lg font-bold font-display shrink-0">Leads</h1>
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button variant={view === "list" ? "secondary" : "ghost"} size="icon" className="h-8 w-8" onClick={() => setView("list")}><List className="h-3.5 w-3.5" /></Button>
          <Button variant={view === "kanban" ? "secondary" : "ghost"} size="icon" className="h-8 w-8" onClick={() => setView("kanban")}><LayoutGrid className="h-3.5 w-3.5" /></Button>
          <Button size="sm" onClick={() => { setEditingLead(null); setShowForm(true); }} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Add
          </Button>
        </div>
      </div>

      <Tabs defaultValue="pipeline" className="flex flex-col flex-1 overflow-hidden">
        {/* Tab Bar + Filters */}
        <div className="px-4 pt-2 pb-1 border-b border-border bg-background shrink-0 space-y-2">
          <div className="flex items-center gap-3 flex-wrap">
            <TabsList className="bg-secondary/50 h-8">
              <TabsTrigger value="pipeline" className="text-xs h-6">Pipeline ({activeLeads.length})</TabsTrigger>
              <TabsTrigger value="lost" className="text-xs h-6">Lost ({lostLeads.length})</TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-1.5 flex-wrap">
              {["all", ...STATUSES.filter(s => s !== "Lost")].map(s => (
                <button key={s} onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${statusFilter === s ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>
                  {s === "all" ? "All" : s}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 ml-auto">
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="h-7 text-xs w-auto min-w-[110px]"><SelectValue placeholder="Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {["Wedding", "Destination Wedding", "Engagement", "Reception", "Corporate Event", "Birthday", "Anniversary", "Other"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="h-7 text-xs w-auto min-w-[110px]"><SelectValue placeholder="Source" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  {["Meta Ads", "Instagram", "Website", "Google Sheets", "Referral", "Walk-in", "Manual Entry"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <TabsContent value="pipeline" className="flex-1 overflow-hidden m-0">
          {view === "kanban" ? (
            <div className="h-full overflow-auto p-4">
              <LeadKanban
                leads={filtered}
                onEdit={(l) => setSelectedLead(l)}
                onStatusChange={async (id, status) => { await base44.entities.Lead.update(id, { lead_status: status }); loadLeads(); }}
              />
            </div>
          ) : (
            <div className="flex h-full overflow-hidden">
              {/* Lead List */}
              <div className={`${selectedLead ? "hidden md:flex" : "flex"} flex-col w-full md:w-72 lg:w-80 shrink-0 border-r border-border overflow-y-auto bg-background`}>
                {filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-8">
                    <p className="text-muted-foreground text-sm">No leads found</p>
                    <Button size="sm" className="mt-3" onClick={() => setShowForm(true)}>Add Lead</Button>
                  </div>
                ) : (
                  filtered.map(lead => (
                    <button
                      key={lead.id}
                      onClick={() => setSelectedLead(lead)}
                      className={`w-full text-left px-4 py-3 border-b border-border hover:bg-secondary/40 transition-colors ${selectedLead?.id === lead.id ? "bg-primary/8 border-l-2 border-l-primary" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-0.5">
                        <p className="font-medium text-sm line-clamp-1">{lead.client_name}</p>
                        <StatusBadge status={lead.lead_status} className="text-xs shrink-0" />
                      </div>
                      <p className="text-xs text-muted-foreground">{lead.event_type || "-"}{lead.city ? ` · ${lead.city}` : ""}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs text-muted-foreground">{lead.phone}</span>
                        {lead.estimated_budget > 0 && <span className="text-xs font-semibold text-primary"><CurrencyDisplay amount={lead.estimated_budget} /></span>}
                      </div>
                      {lead.notes && <p className="text-xs text-muted-foreground mt-1 line-clamp-1 italic">{lead.notes}</p>}
                    </button>
                  ))
                )}
              </div>

              {/* Lead Detail Sidebar */}
              {selectedLead ? (
                <div className="flex-1 overflow-hidden">
                  <LeadDetailSidebar
                    lead={selectedLead}
                    users={users}
                    onClose={() => setSelectedLead(null)}
                    onRefresh={loadLeads}
                    onScheduleMeeting={handleScheduleMeeting}
                    onConvert={handleConvert}
                    onMarkLost={(l) => { setMarkingLost(l); setLossReason(""); setSelectedLead(null); }}
                    onEdit={(l) => { setEditingLead(l); setShowForm(true); }}
                  />
                </div>
              ) : (
                <div className="hidden md:flex flex-1 items-center justify-center text-center">
                  <div>
                    <div className="text-4xl mb-3">👥</div>
                    <p className="font-medium text-muted-foreground">Select a lead to view details</p>
                    <p className="text-sm text-muted-foreground mt-1">or</p>
                    <Button size="sm" className="mt-3 gap-1.5" onClick={() => setShowForm(true)}>
                      <Plus className="h-3.5 w-3.5" /> Add New Lead
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="lost" className="flex-1 overflow-auto m-0 p-4">
          <LostLeadAnalysis leads={lostLeads} users={users} />
        </TabsContent>
      </Tabs>

      {/* Mark Lost Dialog */}
      {markingLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-card border border-border rounded-xl p-6 max-w-sm w-full mx-4 shadow-xl">
            <h3 className="text-base font-semibold mb-1">Mark Lead as Lost</h3>
            <p className="text-sm text-muted-foreground mb-4">{markingLost.client_name}</p>
            <label className="text-sm font-medium mb-2 block">Reason for Loss *</label>
            <select value={lossReason} onChange={e => setLossReason(e.target.value)}
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background mb-4">
              <option value="">Select a reason...</option>
              {LOSS_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setMarkingLost(null)}>Cancel</Button>
              <Button variant="destructive" disabled={!lossReason} onClick={handleMarkLost}>Mark Lost</Button>
            </div>
          </div>
        </div>
      )}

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