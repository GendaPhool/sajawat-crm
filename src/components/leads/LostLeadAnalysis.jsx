import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CurrencyDisplay from "../CurrencyDisplay";

export default function LostLeadAnalysis({ leads, users = [] }) {
  const [sourceFilter, setSourceFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const filtered = leads.filter(l => {
    const matchSource = sourceFilter === "all" || l.lead_source === sourceFilter;
    const matchOwner = ownerFilter === "all" || l.lead_owner === ownerFilter;
    const matchType = typeFilter === "all" || l.event_type === typeFilter;
    return matchSource && matchOwner && matchType;
  });

  // Aggregate by loss reason
  const byReason = {};
  filtered.forEach(l => {
    const r = l.loss_reason || "Unknown";
    byReason[r] = (byReason[r] || 0) + 1;
  });

  const totalLostValue = filtered.reduce((s, l) => s + (l.estimated_budget || 0), 0);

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

      {/* By reason breakdown */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b bg-secondary/30">
          <h3 className="text-sm font-semibold">Breakdown by Loss Reason</h3>
        </div>
        <div className="divide-y divide-border">
          {Object.entries(byReason).sort((a,b) => b[1]-a[1]).map(([reason, count]) => {
            const pct = Math.round((count / filtered.length) * 100);
            return (
              <div key={reason} className="px-4 py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{reason}</p>
                  <div className="w-full bg-secondary rounded-full h-1.5 mt-1">
                    <div className="bg-red-400 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <p className="text-sm font-bold shrink-0">{count} <span className="text-muted-foreground font-normal text-xs">({pct}%)</span></p>
              </div>
            );
          })}
          {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No lost leads matching filters</p>}
        </div>
      </div>

      {/* Lost leads list */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b bg-secondary/30">
          <h3 className="text-sm font-semibold">Lost Leads ({filtered.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-secondary/20">
                <th className="text-left py-2 px-4 font-medium text-muted-foreground">Client</th>
                <th className="text-left py-2 px-4 font-medium text-muted-foreground hidden md:table-cell">Type</th>
                <th className="text-left py-2 px-4 font-medium text-muted-foreground hidden md:table-cell">Budget</th>
                <th className="text-left py-2 px-4 font-medium text-muted-foreground">Reason</th>
                <th className="text-left py-2 px-4 font-medium text-muted-foreground hidden lg:table-cell">Owner</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(l => (
                <tr key={l.id} className="border-b last:border-0 hover:bg-secondary/20">
                  <td className="py-2 px-4 font-medium">{l.client_name}</td>
                  <td className="py-2 px-4 hidden md:table-cell text-muted-foreground">{l.event_type || "-"}</td>
                  <td className="py-2 px-4 hidden md:table-cell"><CurrencyDisplay amount={l.estimated_budget} /></td>
                  <td className="py-2 px-4 text-red-600 text-xs">{l.loss_reason || "-"}</td>
                  <td className="py-2 px-4 hidden lg:table-cell text-muted-foreground">{l.lead_owner || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}