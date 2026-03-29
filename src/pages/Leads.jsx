import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { Plus, Search, LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import LeadFormDialog from "../components/leads/LeadFormDialog";
import LeadDetailPanel from "../components/leads/LeadDetailPanel";
import LeadKanban from "../components/leads/LeadKanban";
import MeetingFormDialog from "../components/meetings/MeetingFormDialog";
import { Users } from "lucide-react";
import { format } from "date-fns";
import CurrencyDisplay from "../components/CurrencyDisplay";

const STATUSES = ["Fresh", "Converted to Opportunity", "Won", "Lost"];

export default function Leads() {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [showMeeting, setShowMeeting] = useState(false);
  const [meetingLead, setMeetingLead] = useState(null);

  const loadLeads = async () => {
    const data = await base44.entities.Lead.list("-created_date", 200);
    setLeads(data);
    setLoading(false);
  };

  useEffect(() => { loadLeads(); }, []);

  const filtered = leads.filter(l => {
    const matchSearch = !search || l.client_name?.toLowerCase().includes(search.toLowerCase()) || l.phone?.includes(search) || l.city?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || l.lead_status === statusFilter;
    return matchSearch && matchStatus;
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
    await base44.entities.Lead.update(lead.id, { lead_status: "Won" });
    setSelectedLead(null);
    loadLeads();
    navigate(`/events/${event.id}`);
  };

  const handleScheduleMeeting = (lead) => {
    setMeetingLead(lead);
    setSelectedLead(null);
    setShowMeeting(true);
  };

  const handleSaveMeeting = async (data) => {
    await base44.entities.Meeting.create({ ...data, lead_id: meetingLead?.id, lead_name: meetingLead?.client_name || data.lead_name });
    await base44.entities.Lead.update(meetingLead.id, { lead_status: "Converted to Opportunity" });
    setShowMeeting(false);
    setMeetingLead(null);
    loadLeads();
  };

  const handleDelete = async (id) => {
    await base44.entities.Lead.delete(id);
    loadLeads();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Leads</h1>
          <p className="text-sm text-muted-foreground mt-1">{leads.length} total leads in pipeline</p>
        </div>
        <Button onClick={() => { setEditingLead(null); setShowForm(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Add Lead
        </Button>
      </div>

      {/* Chip Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <button
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${statusFilter === "all" ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}
          >All</button>
          {STATUSES.map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${statusFilter === s ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}
            >{s}</button>
          ))}
          <div className="flex border rounded-lg overflow-hidden ml-2">
            <Button variant={view === "table" ? "secondary" : "ghost"} size="icon" onClick={() => setView("table")}><List className="h-4 w-4" /></Button>
            <Button variant={view === "kanban" ? "secondary" : "ghost"} size="icon" onClick={() => setView("kanban")}><LayoutGrid className="h-4 w-4" /></Button>
          </div>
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
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Phone</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Event Type</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Budget</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(lead => (
                  <tr key={lead.id} className="border-b last:border-0 hover:bg-secondary/20 transition-colors cursor-pointer" onClick={() => setSelectedLead(lead)}>
                    <td className="py-3 px-4">
                      <p className="font-medium">{lead.client_name}</p>
                      <p className="text-xs text-muted-foreground">{lead.city}{lead.event_date ? ` • ${lead.event_date}` : ""}</p>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">{lead.phone}</td>
                    <td className="py-3 px-4 hidden lg:table-cell text-muted-foreground">{lead.event_type || "-"}</td>
                    <td className="py-3 px-4 hidden md:table-cell"><CurrencyDisplay amount={lead.estimated_budget} /></td>
                    <td className="py-3 px-4"><StatusBadge status={lead.lead_status} /></td>
                    <td className="py-3 px-4 text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => { setEditingLead(lead); setShowForm(true); }}>Edit</Button>
                        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(lead.id)}>Delete</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <LeadFormDialog open={showForm} onOpenChange={setShowForm} lead={editingLead} onSave={handleSave} />
      <LeadDetailPanel
        lead={selectedLead}
        open={!!selectedLead}
        onClose={() => setSelectedLead(null)}
        onRefresh={loadLeads}
        onScheduleMeeting={handleScheduleMeeting}
        onConvert={handleConvert}
      />
      <MeetingFormDialog
        open={showMeeting}
        onOpenChange={setShowMeeting}
        meeting={meetingLead ? { lead_name: meetingLead.client_name, lead_id: meetingLead.id } : null}
        onSave={handleSaveMeeting}
        leads={leads.filter(l => l.lead_status !== "Lost")}
      />
    </div>
  );
}