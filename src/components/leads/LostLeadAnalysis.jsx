import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { RotateCcw, Trash2, AlertTriangle } from "lucide-react";
import CurrencyDisplay from "../CurrencyDisplay";
import { base44 } from "@/api/base44Client";

function ConfirmDeleteDialog({ open, title, message, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div className="bg-card border border-border rounded-xl p-6 max-w-sm w-full mx-4 shadow-xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="h-9 w-9 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </div>
          <h3 className="text-base font-semibold">{title}</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-5">{message}</p>
        <div className="flex gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
          <Button variant="destructive" size="sm" onClick={onConfirm}>Delete</Button>
        </div>
      </div>
    </div>
  );
}

function LostLeadCard({ lead, onRestore, onDeleteLead }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-sm truncate">{lead.client_name}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {lead.event_type || "—"}{lead.city ? ` · ${lead.city}` : ""}
          </p>
        </div>
        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-red-100 text-red-700 shrink-0">
          Lost
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 text-xs text-muted-foreground">
        {lead.estimated_budget > 0 && (
          <div>💰 <CurrencyDisplay amount={lead.estimated_budget} /></div>
        )}
        {lead.event_date && <div>📅 {lead.event_date}</div>}
        {lead.lead_source && <div>🔗 {lead.lead_source}</div>}
        {lead.lead_owner && <div>👤 {lead.lead_owner}</div>}
      </div>

      {lead.loss_reason && (
        <div className="rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-xs text-red-700">
          <span className="font-medium">Reason: </span>{lead.loss_reason}
        </div>
      )}

      {lead.notes && (
        <p className="text-xs text-muted-foreground line-clamp-2">{lead.notes}</p>
      )}

      <div className="flex gap-2 pt-1 border-t border-border">
        <Button
          size="sm"
          variant="outline"
          className="flex-1 gap-1.5 text-xs"
          onClick={() => onRestore(lead)}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Restore Lead
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="gap-1.5 text-xs text-red-500 hover:text-red-600 hover:bg-red-50"
          onClick={() => onDeleteLead(lead)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export default function LostLeadAnalysis({ leads, users = [], onRefresh }) {
  const [sourceFilter, setSourceFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [deletingLead, setDeletingLead] = useState(null);
  const [deleteMode, setDeleteMode] = useState(null); // "lead_only" | "lead_and_event"

  const filtered = leads.filter(l => {
    const matchSource = sourceFilter === "all" || l.lead_source === sourceFilter;
    const matchOwner = ownerFilter === "all" || l.lead_owner === ownerFilter;
    const matchType = typeFilter === "all" || l.event_type === typeFilter;
    return matchSource && matchOwner && matchType;
  });

  const byReason = {};
  filtered.forEach(l => {
    const r = l.loss_reason || "Unknown";
    byReason[r] = (byReason[r] || 0) + 1;
  });

  const totalLostValue = filtered.reduce((s, l) => s + (l.estimated_budget || 0), 0);

  const handleRestore = async (lead) => {
    await base44.entities.Lead.update(lead.id, { lead_status: "Fresh", loss_reason: "" });
    onRefresh?.();
  };

  const handleDeleteLead = (lead) => {
    setDeletingLead(lead);
    setDeleteMode(null);
  };

  const confirmDelete = async () => {
    if (!deletingLead) return;
    if (deleteMode === "lead_and_event" && deletingLead.lead_id) {
      // Find and delete associated event
      const events = await base44.entities.Event.filter({ lead_id: deletingLead.id }).catch(() => []);
      await Promise.all(events.map(e => base44.entities.Event.delete(e.id)));
    }
    await base44.entities.Lead.delete(deletingLead.id);
    setDeletingLead(null);
    setDeleteMode(null);
    onRefresh?.();
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="h-8 text-xs w-auto min-w-[130px]"><SelectValue placeholder="Source" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            {["Meta Ads", "Instagram", "Website", "Google Sheets", "Referral", "Walk-in", "Manual Entry"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={ownerFilter} onValueChange={setOwnerFilter}>
          <SelectTrigger className="h-8 text-xs w-auto min-w-[140px]"><SelectValue placeholder="Owner" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Owners</SelectItem>
            {users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="h-8 text-xs w-auto min-w-[140px]"><SelectValue placeholder="Event Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {["Wedding", "Destination Wedding", "Engagement", "Reception", "Corporate Event", "Birthday", "Anniversary", "Other"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="rounded-xl bg-red-50 border border-red-100 p-4">
          <p className="text-xs font-medium text-red-600 uppercase tracking-wider">Total Lost</p>
          <p className="text-2xl font-bold mt-1">{filtered.length}</p>
        </div>
        <div className="rounded-xl bg-orange-50 border border-orange-100 p-4">
          <p className="text-xs font-medium text-orange-600 uppercase tracking-wider">Revenue Lost</p>
          <p className="text-2xl font-bold mt-1"><CurrencyDisplay amount={totalLostValue} /></p>
        </div>
        <div className="rounded-xl bg-amber-50 border border-amber-100 p-4">
          <p className="text-xs font-medium text-amber-600 uppercase tracking-wider">Top Reason</p>
          <p className="text-base font-bold mt-1 truncate">{Object.entries(byReason).sort((a,b) => b[1]-a[1])[0]?.[0] || "—"}</p>
        </div>
      </div>

      {/* Lost lead cards grid */}
      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-10">No lost leads matching filters.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(lead => (
            <LostLeadCard
              key={lead.id}
              lead={lead}
              onRestore={handleRestore}
              onDeleteLead={handleDeleteLead}
            />
          ))}
        </div>
      )}

      {/* Delete confirmation with options */}
      {deletingLead && !deleteMode && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
          <div className="bg-card border border-border rounded-xl p-6 max-w-sm w-full mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-9 w-9 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="h-4 w-4 text-red-600" />
              </div>
              <h3 className="text-base font-semibold">Delete "{deletingLead.client_name}"</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-5">What would you like to delete?</p>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                className="justify-start gap-2"
                onClick={() => setDeleteMode("lead_only")}
              >
                <Trash2 className="h-4 w-4 text-red-500" />
                Delete lead only
              </Button>
              <Button
                variant="outline"
                className="justify-start gap-2 text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => setDeleteMode("lead_and_event")}
              >
                <Trash2 className="h-4 w-4" />
                Delete lead + associated event
              </Button>
              <Button variant="ghost" onClick={() => setDeletingLead(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteDialog
        open={!!deleteMode}
        title={deleteMode === "lead_and_event" ? "Delete Lead & Event" : "Delete Lead"}
        message={
          deleteMode === "lead_and_event"
            ? `This will permanently delete the lead and any associated event for "${deletingLead?.client_name}". This cannot be undone.`
            : `This will permanently delete the lead record for "${deletingLead?.client_name}". This cannot be undone.`
        }
        onConfirm={confirmDelete}
        onCancel={() => { setDeleteMode(null); setDeletingLead(null); }}
      />
    </div>
  );
}