import CurrencyDisplay from "../CurrencyDisplay";
import { cn } from "@/lib/utils";

const stages = ["Fresh", "Converted to Opportunity", "Won", "Lost"];

const stageColors = {
  "Fresh": "border-t-blue-500",
  "Converted to Opportunity": "border-t-purple-500",
  "Won": "border-t-green-500",
  "Lost": "border-t-red-500",
};

export default function LeadKanban({ leads, onEdit, onStatusChange }) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {stages.map(stage => {
        const stageLeads = leads.filter(l => l.lead_status === stage);
        return (
          <div key={stage} className="min-w-[280px] flex-shrink-0">
            <div className={cn("rounded-xl border border-border bg-card border-t-4", stageColors[stage])}>
              <div className="px-4 py-3 border-b border-border">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{stage}</h3>
                  <span className="text-xs bg-secondary rounded-full px-2 py-0.5 font-medium">{stageLeads.length}</span>
                </div>
              </div>
              <div className="p-2 space-y-2 max-h-[60vh] overflow-y-auto">
                {stageLeads.map(lead => (
                  <div
                    key={lead.id}
                    onClick={() => onEdit(lead)}
                    className="rounded-lg bg-background border border-border p-3 cursor-pointer hover:shadow-md transition-shadow"
                  >
                    <p className="text-sm font-medium">{lead.client_name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{lead.event_type || "No type"} {lead.city ? `• ${lead.city}` : ""}</p>
                    {lead.estimated_budget > 0 && (
                      <p className="text-xs font-semibold text-primary mt-2"><CurrencyDisplay amount={lead.estimated_budget} /></p>
                    )}
                    {lead.event_date && <p className="text-xs text-muted-foreground mt-1">📅 {lead.event_date}</p>}
                    {lead.lead_owner && <p className="text-xs text-muted-foreground mt-1">👤 {lead.lead_owner}</p>}
                  </div>
                ))}
                {stageLeads.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-6">No leads here</p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}