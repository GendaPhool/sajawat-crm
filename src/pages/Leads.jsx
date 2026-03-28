import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Search, LayoutGrid, List, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import LeadFormDialog from "../components/leads/LeadFormDialog";
import LeadKanban from "../components/leads/LeadKanban";
import { Users } from "lucide-react";
import { format } from "date-fns";
import CurrencyDisplay from "../components/CurrencyDisplay";

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);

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

  const handleEdit = (lead) => {
    setEditingLead(lead);
    setShowForm(true);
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

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {["New Lead", "Contacted", "Meeting Scheduled", "Proposal Sent", "Negotiation", "Converted to Event", "Lost"].map(s => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex border rounded-lg overflow-hidden">
          <Button variant={view === "table" ? "secondary" : "ghost"} size="icon" onClick={() => setView("table")}>
            <List className="h-4 w-4" />
          </Button>
          <Button variant={view === "kanban" ? "secondary" : "ghost"} size="icon" onClick={() => setView("kanban")}>
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No leads found" description="Start by adding your first lead to the pipeline" action={<Button onClick={() => setShowForm(true)}>Add Lead</Button>} />
      ) : view === "kanban" ? (
        <LeadKanban leads={filtered} onEdit={handleEdit} onStatusChange={async (id, status) => { await base44.entities.Lead.update(id, { lead_status: status }); loadLeads(); }} />
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-secondary/30">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Client</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Phone</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">City</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Event Type</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Budget</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Source</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(lead => (
                  <tr key={lead.id} className="border-b last:border-0 hover:bg-secondary/20 transition-colors">
                    <td className="py-3 px-4">
                      <div>
                        <p className="font-medium">{lead.client_name}</p>
                        <p className="text-xs text-muted-foreground">{lead.email}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">{lead.phone}</td>
                    <td className="py-3 px-4 hidden lg:table-cell">{lead.city}</td>
                    <td className="py-3 px-4 hidden lg:table-cell">{lead.event_type}</td>
                    <td className="py-3 px-4 hidden md:table-cell"><CurrencyDisplay amount={lead.estimated_budget} /></td>
                    <td className="py-3 px-4"><StatusBadge status={lead.lead_status} /></td>
                    <td className="py-3 px-4 hidden lg:table-cell text-muted-foreground">{lead.lead_source}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(lead)}>Edit</Button>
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

      <LeadFormDialog
        open={showForm}
        onOpenChange={setShowForm}
        lead={editingLead}
        onSave={handleSave}
      />
    </div>
  );
}