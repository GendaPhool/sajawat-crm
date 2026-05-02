import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { Plus, Search, LayoutGrid, List, Phone, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import LeadFormDialog from "../components/leads/LeadFormDialog";
import LeadDetailPanel from "../components/leads/LeadDetailPanel";
import LeadKanban from "../components/leads/LeadKanban";
import MeetingFormDialog from "../components/meetings/MeetingFormDialog";
import LostLeadAnalysis from "../components/leads/LostLeadAnalysis";
import { Users } from "lucide-react";
import CurrencyDisplay from "../components/CurrencyDisplay";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const STATUSES = ["Fresh", "Converted to Opportunity", "Lost"];
const LOSS_REASONS = [
  "Budget too high", "Went with competitor", "Postponed event", "Cancelled event",
  "No response", "Outside service area", "Package mismatch", "Other"
];

export default function Leads() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [budgetFilter, setBudgetFilter] = useState("all");
  const [activityFilter, setActivityFilter] = useState("all");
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

  useEffect(() => { loadLeads(); }, []);

  const budgetRanges = {
    "all": () => true,
    "under5L": l => (l.estimated_budget || 0) < 500000,
    "5L-15L": l => (l.estimated_budget || 0) >= 500000 && (l.estimated_budget || 0) < 1500000,
    "15L-50L": l => (l.estimated_budget || 0) >= 1500000 && (l.estimated_budget || 0) < 5000000,
    "above50L": l => (l.estimated_budget || 0) >= 5000000,
  };

  const now = new Date();
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

  const filtered = leads.filter(l => {
    if (statusFilter === "active") return l.lead_status !== "Lost";
    const matchSearch = !search || l.client_name?.toLowerCase().includes(search.toLowerCase()) || l.phone?.includes(search) || l.city?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || l.lead_status === statusFilter;
    const matchType = typeFilter === "all" || l.event_type === typeFilter;
    const matchSource = sourceFilter === "all" || l.lead_source === sourceFilter;
    const matchOwner = ownerFilter === "all" || l.lead_owner === ownerFilter;
    const matchBudget = (budgetRanges[budgetFilter] || (() => true))(l);
    const matchActivity = activityFilter === "all" || (activityFilter === "no_activity" && (!l.last_activity_date || new Date(l.last_activity_date) < sevenDaysAgo));
    return matchSearch && matchStatus && matchType && matchSource && matchOwner && matchBudget && matchActivity;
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
    // Transfer call logs and meetings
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

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  }

  const activeLeads = leads.filter(l => l.lead_status !== "Lost");
  const lostLeads = leads.filter(l => l.lead_status === "Lost");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Leads</h1>
          <p className="text-sm text-muted-foreground mt-1">{activeLeads.length} active · {lostLeads.length} lost</p>
        </div>
        <Button onClick={() => { setEditingLead(null); setShowForm(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Add Lead
        </Button>
      </div>

      <Tabs defaultValue="pipeline" className="space-y-4">
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="lost">Lost Analysis ({lostLeads.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pipeline" className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name, phone, city..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              {/* Status chips */}
              {["all", ...STATUSES].map(s => (
                <button key={s} onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${statusFilter === s ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>
                  {s === "all" ? "All" : s}
                </button>
              ))}
              <div className="ml-auto flex gap-2">
                <Button variant={view === "table" ? "secondary" : "ghost"} size="icon" onClick={() => setView("table")}><List className="h-4 w-4" /></Button>
                <Button variant={view === "kanban" ? "secondary" : "ghost"} size="icon" onClick={() => setView("kanban")}><LayoutGrid className="h-4 w-4" /></Button>
              </div>
            </div>
            {/* Advanced filters */}
            <div className="flex flex-wrap gap-2">
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="h-8 text-xs w-auto min-w-[140px]"><SelectValue placeholder="Event Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Event Types</SelectItem>
                  {["Wedding", "Destination Wedding", "Engagement", "Reception", "Corporate Event", "Birthday", "Anniversary", "Other"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="h-8 text-xs w-auto min-w-[130px]"><SelectValue placeholder="Source" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  {["Meta Ads", "Instagram", "Website", "Google Sheets", "Referral", "Walk-in", "Manual Entry"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={ownerFilter} onValueChange={setOwnerFilter}>
                <SelectTrigger className="h-8 text-xs w-auto min-w-[140px]"><SelectValue placeholder="Assigned To" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Owners</SelectItem>
                  {users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={budgetFilter} onValueChange={setBudgetFilter}>
                <SelectTrigger className="h-8 text-xs w-auto min-w-[140px]"><SelectValue placeholder="Budget Range" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Budgets</SelectItem>
                  <SelectItem value="under5L">Under ₹5L</SelectItem>
                  <SelectItem value="5L-15L">₹5L – ₹15L</SelectItem>
                  <SelectItem value="15L-50L">₹15L – ₹50L</SelectItem>
                  <SelectItem value="above50L">Above ₹50L</SelectItem>
                </SelectContent>
              </Select>
              <Select value={activityFilter} onValueChange={setActivityFilter}>
                <SelectTrigger className="h-8 text-xs w-auto min-w-[140px]"><SelectValue placeholder="Activity" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Leads</SelectItem>
                  <SelectItem value="no_activity">No Activity (7d+)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={Users} title="No leads found" description="Start by adding your first lead" action={<Button onClick={() => setShowForm(true)}>Add Lead</Button>} />
          ) : view === "kanban" ? (
            <LeadKanban leads={filtered} onEdit={(l) => setSelectedLead(l)} onStatusChange={async (id, status) => { await base44.entities.Lead.update(id, { lead_status: status }); loadLeads(); }} />
          ) : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-secondary/30">
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Client</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Notes</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Budget</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(lead => (
                      <tr key={lead.id} className="border-b last:border-0 hover:bg-secondary/20 transition-colors cursor-pointer" onClick={() => setSelectedLead(lead)}>
                        <td className="py-3 px-4">
                          <p className="font-medium">{lead.client_name}</p>
                          <p className="text-xs text-muted-foreground">{lead.event_type || "-"}{lead.city ? ` · ${lead.city}` : ""}</p>
                          {lead.lead_owner && <p className="text-xs text-muted-foreground">👤 {lead.lead_owner}</p>}
                        </td>
                        <td className="py-3 px-4 hidden md:table-cell">
                          <p className="text-xs text-muted-foreground line-clamp-2 max-w-[200px]">{lead.notes || <span className="italic">No notes</span>}</p>
                        </td>
                        <td className="py-3 px-4 hidden lg:table-cell"><CurrencyDisplay amount={lead.estimated_budget} /></td>
                        <td className="py-3 px-4"><StatusBadge status={lead.lead_status} /></td>
                        <td className="py-3 px-4 text-right" onClick={e => e.stopPropagation()}>
                          <div className="flex justify-end gap-1">
                            {lead.phone && (
                              <a href={`tel:${lead.phone}`}>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" title="Call">
                                  <Phone className="h-3.5 w-3.5" />
                                </Button>
                              </a>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => { setEditingLead(lead); setShowForm(true); }}>Edit</Button>
                            {lead.lead_status !== "Lost" && (
                              <Button variant="ghost" size="sm" className="text-red-500" onClick={() => { setMarkingLost(lead); setLossReason(""); }}>Mark Lost</Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="lost">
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
            <select
              value={lossReason}
              onChange={e => setLossReason(e.target.value)}
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background mb-4"
            >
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
      <LeadDetailPanel
        lead={selectedLead}
        open={!!selectedLead}
        onClose={() => setSelectedLead(null)}
        onRefresh={loadLeads}
        onScheduleMeeting={handleScheduleMeeting}
        onConvert={handleConvert}
        onMarkLost={(l) => { setMarkingLost(l); setLossReason(""); setSelectedLead(null); }}
        users={users}
      />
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