import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { RotateCcw, Trash2, AlertTriangle, Phone, Mail, Calendar, MessageSquare } from "lucide-react";
import CurrencyDisplay from "../CurrencyDisplay";
import { base44 } from "@/api/base44Client";
import MobileFullPage from "../MobileFullPage";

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
          <Button variant="destructive" size="sm" onClick={onConfirm}>Delete Permanently</Button>
        </div>
      </div>
    </div>
  );
}

function LostLeadCard({ lead, selected, onClick }) {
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
        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-red-100 text-red-700 shrink-0">
          Lost
        </span>
      </div>
      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
        {lead.estimated_budget > 0 && <span>💰 <CurrencyDisplay amount={lead.estimated_budget} /></span>}
        {lead.event_date && <span>📅 {lead.event_date}</span>}
        {lead.loss_reason && <span className="text-red-500 truncate">⚠ {lead.loss_reason}</span>}
      </div>
    </div>
  );
}

function LostLeadDetailPane({ lead, onRestore, onDelete }) {
  if (!lead) return (
    <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
      <div className="text-center">
        <p className="text-2xl mb-2">😔</p>
        <p>Select a lost lead to view details</p>
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden border-l border-border bg-card">
      {/* Header */}
      <div className="flex items-start justify-between px-5 py-4 border-b border-border shrink-0 gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-semibold text-base">{lead.client_name}</h2>
            <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-red-100 text-red-700">Lost</span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{lead.event_type || "—"}{lead.city ? ` · ${lead.city}` : ""}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-2 text-sm">
          {lead.phone && <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-3.5 w-3.5 shrink-0" />{lead.phone}</div>}
          {lead.email && <div className="flex items-center gap-2 text-muted-foreground truncate"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{lead.email}</span></div>}
          {lead.event_date && <div className="text-muted-foreground">📅 {lead.event_date}</div>}
          {lead.estimated_budget > 0 && <div className="text-muted-foreground">💰 <CurrencyDisplay amount={lead.estimated_budget} /></div>}
          {lead.lead_source && <div className="text-muted-foreground">🔗 {lead.lead_source}</div>}
          {lead.lead_owner && <div className="text-muted-foreground">👤 {lead.lead_owner}</div>}
          {lead.guest_count && <div className="text-muted-foreground">👥 {lead.guest_count} guests</div>}
        </div>

        {/* Loss Reason */}
        {lead.loss_reason && (
          <div className="rounded-lg bg-red-50 border border-red-100 px-4 py-3">
            <p className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-1">Loss Reason</p>
            <p className="text-sm text-red-700">{lead.loss_reason}</p>
          </div>
        )}

        {/* Notes */}
        {lead.notes && (
          <div className="rounded-lg bg-secondary/30 p-3 text-sm">
            <p className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Notes</p>
            <p>{lead.notes}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-border">
          <Button size="sm" className="gap-1.5 bg-green-600 hover:bg-green-700 text-white" onClick={() => onRestore(lead)}>
            <RotateCcw className="h-3.5 w-3.5" /> Restore Lead
          </Button>
          {lead.phone && (
            <a href={`tel:${lead.phone}`}><Button size="sm" variant="outline" className="gap-1.5"><Phone className="h-3.5 w-3.5" /> Call</Button></a>
          )}
          {lead.phone && (
            <a href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline" className="gap-1.5 text-green-600 border-green-300"><MessageSquare className="h-3.5 w-3.5" /> WhatsApp</Button>
            </a>
          )}
          <Button size="sm" variant="ghost" className="gap-1.5 text-red-500 hover:bg-red-50" onClick={() => onDelete(lead)}>
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function LostLeadAnalysis({ leads, users = [], onRefresh }) {
  const [sourceFilter, setSourceFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedLead, setSelectedLead] = useState(null);
  const [deletingLead, setDeletingLead] = useState(null);
  const [deleteMode, setDeleteMode] = useState(null);

  const filtered = leads.filter(l => {
    const matchSource = sourceFilter === "all" || l.lead_source === sourceFilter;
    const matchOwner = ownerFilter === "all" || l.lead_owner === ownerFilter;
    const matchType = typeFilter === "all" || l.event_type === typeFilter;
    return matchSource && matchOwner && matchType;
  });

  const byReason = {};
  filtered.forEach(l => { const r = l.loss_reason || "Unknown"; byReason[r] = (byReason[r] || 0) + 1; });
  const totalLostValue = filtered.reduce((s, l) => s + (l.estimated_budget || 0), 0);
  const topReason = Object.entries(byReason).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

  const handleRestore = async (lead) => {
    await base44.entities.Lead.update(lead.id, { lead_status: "Fresh", loss_reason: "" });
    setSelectedLead(null);
    onRefresh?.();
  };

  const handleDelete = (lead) => {
    setDeletingLead(lead);
    setDeleteMode(null);
  };

  const confirmDelete = async () => {
    if (!deletingLead) return;
    if (deleteMode === "lead_and_event") {
      const events = await base44.entities.Event.filter({ lead_id: deletingLead.id }).catch(() => []);
      await Promise.all(events.map(e => base44.entities.Event.delete(e.id)));
    }
    await base44.entities.Lead.delete(deletingLead.id);
    if (selectedLead?.id === deletingLead.id) setSelectedLead(null);
    setDeletingLead(null);
    setDeleteMode(null);
    onRefresh?.();
  };

  return (
    <div className="flex flex-col h-full overflow-hidden -mx-4 md:-mx-6">
      {/* Compact top bar: filters + stats inline */}
      <div className="flex flex-wrap items-center gap-3 px-4 md:px-6 py-3 border-b border-border bg-background shrink-0">
        {/* Inline stats */}
        <div className="flex items-center gap-4 text-sm mr-2">
          <span className="text-muted-foreground">Lost: <strong className="text-foreground">{filtered.length}</strong></span>
          <span className="text-muted-foreground hidden sm:inline">Lost Value: <strong className="text-foreground"><CurrencyDisplay amount={totalLostValue} /></strong></span>
          <span className="text-muted-foreground hidden md:inline">Top Reason: <strong className="text-red-600">{topReason}</strong></span>
        </div>
        <div className="flex flex-wrap gap-2 ml-auto">
          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="h-8 text-xs w-auto min-w-[120px]"><SelectValue placeholder="Source" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              {["Meta Ads", "Instagram", "Website", "Google Sheets", "Referral", "Walk-in", "Manual Entry"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={ownerFilter} onValueChange={setOwnerFilter}>
            <SelectTrigger className="h-8 text-xs w-auto min-w-[120px]"><SelectValue placeholder="Owner" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Owners</SelectItem>
              {users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-8 text-xs w-auto min-w-[120px]"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {["Wedding", "Destination Wedding", "Engagement", "Reception", "Corporate Event", "Birthday", "Anniversary", "Other"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Side by side layout */}
      {filtered.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
          <p>No lost leads matching filters.</p>
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          {/* Cards list */}
          <div className={`flex flex-col overflow-hidden ${selectedLead ? "md:w-80 lg:w-96 md:shrink-0" : "flex-1"} flex-1 md:flex-none`}>
            <div className="flex-1 overflow-y-auto px-4 md:px-6 py-3 space-y-2 pb-4">
              {filtered.map(lead => (
                <LostLeadCard
                  key={lead.id}
                  lead={lead}
                  selected={selectedLead?.id === lead.id}
                  onClick={() => setSelectedLead(selectedLead?.id === lead.id ? null : lead)}
                />
              ))}
            </div>
          </div>

          {/* Detail pane — desktop */}
          {selectedLead && (
            <div className="hidden md:flex flex-1 overflow-hidden">
              <LostLeadDetailPane
                lead={selectedLead}
                onRestore={handleRestore}
                onDelete={handleDelete}
              />
            </div>
          )}
        </div>
      )}

      {/* Mobile detail */}
      <MobileFullPage open={!!selectedLead} onClose={() => setSelectedLead(null)}>
        <LostLeadDetailPane
          lead={selectedLead}
          onRestore={handleRestore}
          onDelete={handleDelete}
        />
      </MobileFullPage>

      {/* Delete mode picker */}
      {deletingLead && !deleteMode && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
          <div className="bg-card border border-border rounded-xl p-6 max-w-sm w-full mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-9 w-9 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="h-4 w-4 text-red-600" />
              </div>
              <h3 className="text-base font-semibold">Delete "{deletingLead.client_name}"</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">What would you like to delete?</p>
            <div className="flex flex-col gap-2">
              <Button variant="outline" className="justify-start gap-2" onClick={() => setDeleteMode("lead_only")}>
                <Trash2 className="h-4 w-4 text-red-500" /> Delete lead only
              </Button>
              <Button variant="outline" className="justify-start gap-2 text-red-600 border-red-200 hover:bg-red-50" onClick={() => setDeleteMode("lead_and_event")}>
                <Trash2 className="h-4 w-4" /> Delete lead + associated event
              </Button>
              <Button variant="ghost" onClick={() => setDeletingLead(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteDialog
        open={!!deleteMode}
        title={deleteMode === "lead_and_event" ? "Delete Lead & Event" : "Delete Lead"}
        message={deleteMode === "lead_and_event"
          ? `Permanently delete the lead and any associated event for "${deletingLead?.client_name}"? This cannot be undone.`
          : `Permanently delete the lead record for "${deletingLead?.client_name}"? This cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => { setDeleteMode(null); setDeletingLead(null); }}
      />
    </div>
  );
}