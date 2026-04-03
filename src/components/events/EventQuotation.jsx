import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { FileText, Send, CheckCircle2, XCircle, Clock, Link2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Link } from "react-router-dom";

const STATUS_COLOR = {
  "Draft": "bg-gray-100 text-gray-600",
  "Sent": "bg-blue-100 text-blue-700",
  "Accepted": "bg-green-100 text-green-700",
  "Rejected": "bg-red-100 text-red-700",
  "Revised": "bg-amber-100 text-amber-700",
};
const STATUS_ICONS = { "Draft": Clock, "Sent": Send, "Accepted": CheckCircle2, "Rejected": XCircle, "Revised": FileText };

function getQuoteUrl(quoteId) {
  return `${window.location.origin}/quote/${quoteId}`;
}

export default function EventQuotation({ event }) {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Quotation.filter({ event_id: event.id })
      .then(data => {
        setQuotes(data.sort((a, b) => (b.version || 1) - (a.version || 1)));
        setLoading(false);
      });
  }, [event.id]);

  if (loading) return <div className="flex items-center justify-center h-20"><div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold">Quotations ({quotes.length})</h3>
          <p className="text-xs text-muted-foreground">Manage quotations from the Quotations tab</p>
        </div>
        <Link to="/quotations">
          <Button size="sm" variant="outline" className="gap-1.5 text-xs">
            <FileText className="h-3.5 w-3.5" /> Go to Quotations
          </Button>
        </Link>
      </div>

      {quotes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium">No quotations yet</p>
          <p className="text-xs text-muted-foreground mt-1">Create quotations from the Quotations tab in the sidebar.</p>
          <Link to="/quotations">
            <Button size="sm" className="mt-4">Open Quotations</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {quotes.map(q => {
            const Icon = STATUS_ICONS[q.status] || FileText;
            const quoteUrl = getQuoteUrl(q.id);
            return (
              <div key={q.id} className="rounded-xl border border-border bg-card p-4 flex items-center gap-3 flex-wrap">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold">{q.quote_number || `Quote v${q.version}`}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[q.status] || "bg-gray-100 text-gray-600"}`}>{q.status}</span>
                    <span className="text-xs text-muted-foreground">v{q.version}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground flex-wrap">
                    {q.total_amount > 0 && <span>₹{Number(q.total_amount).toLocaleString("en-IN")}</span>}
                    {q.valid_until && <span>Valid till {q.valid_until}</span>}
                    {q.created_date && <span>{format(new Date(q.created_date), "MMM d, yyyy")}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a href={quoteUrl} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="outline" className="gap-1 text-xs h-7">
                      <ExternalLink className="h-3 w-3" /> View
                    </Button>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}