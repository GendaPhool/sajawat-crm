import { Phone, Mail, Building2, MapPin, X, Edit2, CalendarDays, FileText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import StatusBadge from "../StatusBadge";
import { format } from "date-fns";

export default function CustomerDetailPanel({ customer, events, leads, quotations, onClose, onEdit }) {
  const customerEvents = events.filter(e =>
    e.client_phone === customer.phone || e.lead_id === customer.lead_id
  );
  const eventIds = customerEvents.map(e => e.id);
  const customerLeads = leads.filter(l =>
    l.phone === customer.phone || l.id === customer.lead_id
  );
  const customerQuotes = quotations.filter(q => eventIds.includes(q.event_id));

  const totalRevenue = customerEvents.reduce((s, e) => s + (e.total_event_value || 0), 0);
  const totalReceived = customerEvents.reduce((s, e) => s + (e.amount_received || 0), 0);
  const outstanding = totalRevenue - totalReceived;

  const fmt = (d) => { try { return format(new Date(d), "dd MMM yyyy"); } catch { return d; } };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4">
      <div className="bg-background rounded-xl border border-border w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-background border-b border-border p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-lg font-bold text-primary">{customer.client_name?.[0]?.toUpperCase()}</span>
            </div>
            <div>
              <h2 className="font-bold text-lg font-display">{customer.client_name}</h2>
              {customer.company_name && <p className="text-sm text-muted-foreground flex items-center gap-1"><Building2 className="h-3 w-3" />{customer.company_name}</p>}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onEdit}><Edit2 className="h-4 w-4 mr-1" />Edit</Button>
            <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
          </div>
        </div>

        <div className="p-5 space-y-6">
          {/* Contact Info */}
          <div className="grid grid-cols-2 gap-3">
            {customer.phone && (
              <a href={`tel:${customer.phone}`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground p-2 rounded-lg hover:bg-secondary">
                <Phone className="h-4 w-4 text-primary" />{customer.phone}
              </a>
            )}
            {customer.email && (
              <a href={`mailto:${customer.email}`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground p-2 rounded-lg hover:bg-secondary">
                <Mail className="h-4 w-4 text-primary" />{customer.email}
              </a>
            )}
            {customer.city && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground p-2">
                <MapPin className="h-4 w-4 text-primary" />{customer.city}
              </p>
            )}
            {customer.gst_number && (
              <p className="text-sm text-muted-foreground p-2">GST: {customer.gst_number}</p>
            )}
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2">
            {customer.phone && (
              <a href={`tel:${customer.phone}`}><Button size="sm" variant="outline"><Phone className="h-3 w-3 mr-1" />Call</Button></a>
            )}
            {customer.email && (
              <a href={`mailto:${customer.email}`}><Button size="sm" variant="outline"><Mail className="h-3 w-3 mr-1" />Email</Button></a>
            )}
            {customer.phone && (
              <a href={`https://wa.me/91${customer.phone}`} target="_blank" rel="noreferrer">
                <Button size="sm" variant="outline">💬 WhatsApp</Button>
              </a>
            )}
          </div>

          {/* Financial Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-secondary/50 p-3 text-center">
              <p className="text-xl font-bold text-primary">₹{(totalRevenue / 100000).toFixed(1)}L</p>
              <p className="text-xs text-muted-foreground">Total Revenue</p>
            </div>
            <div className="rounded-lg bg-secondary/50 p-3 text-center">
              <p className="text-xl font-bold text-green-600">₹{(totalReceived / 100000).toFixed(1)}L</p>
              <p className="text-xs text-muted-foreground">Received</p>
            </div>
            <div className="rounded-lg bg-secondary/50 p-3 text-center">
              <p className="text-xl font-bold text-red-600">₹{(outstanding / 100000).toFixed(1)}L</p>
              <p className="text-xs text-muted-foreground">Outstanding</p>
            </div>
          </div>

          {/* Events */}
          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2"><CalendarDays className="h-4 w-4" />Events ({customerEvents.length})</h3>
            {customerEvents.length === 0 ? (
              <p className="text-xs text-muted-foreground">No events yet</p>
            ) : (
              <div className="space-y-2">
                {customerEvents.map(e => (
                  <Link key={e.id} to={`/events/${e.id}`} onClick={onClose} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors">
                    <div>
                      <p className="text-sm font-medium">{e.event_name}</p>
                      <p className="text-xs text-muted-foreground">{e.start_date ? fmt(e.start_date) : ""} · {e.venue || e.event_location || ""}</p>
                    </div>
                    <StatusBadge status={e.event_status} />
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Leads */}
          {customerLeads.length > 0 && (
            <div>
              <h3 className="font-semibold text-sm mb-2">Leads ({customerLeads.length})</h3>
              <div className="space-y-2">
                {customerLeads.map(l => (
                  <div key={l.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
                    <div>
                      <p className="text-sm font-medium">{l.event_type || "Lead"}</p>
                      <p className="text-xs text-muted-foreground">{l.event_date ? fmt(l.event_date) : ""}</p>
                    </div>
                    <StatusBadge status={l.lead_status} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quotations */}
          <div>
            <h3 className="font-semibold text-sm mb-2 flex items-center gap-2"><FileText className="h-4 w-4" />Quotations ({customerQuotes.length})</h3>
            {customerQuotes.length === 0 ? (
              <p className="text-xs text-muted-foreground">No quotations yet</p>
            ) : (
              <div className="space-y-2">
                {customerQuotes.map(q => (
                  <div key={q.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
                    <div>
                      <p className="text-sm font-medium">{q.quote_number || `Quote v${q.version}`}</p>
                      <p className="text-xs text-muted-foreground">{q.event_name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={q.status} />
                      <a href={`/quote/${q.id}`} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">View</a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {customer.notes && (
            <div>
              <h3 className="font-semibold text-sm mb-1">Notes</h3>
              <p className="text-sm text-muted-foreground bg-secondary/30 rounded-lg p-3">{customer.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}