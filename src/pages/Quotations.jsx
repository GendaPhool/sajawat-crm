import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Search, FileText, Send, CheckCircle2, XCircle, Clock, Copy, Trash2, Eye, Edit2, Download, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { Link } from "react-router-dom";
import StatusBadge from "../components/StatusBadge";
import CurrencyDisplay from "../components/CurrencyDisplay";
import QuotationForm from "../components/quotations/QuotationForm";
import BrandSettingsDialog from "../components/quotations/BrandSettingsDialog";

const STATUS_COLOR = {
  "Draft": "bg-gray-100 text-gray-600",
  "Sent": "bg-blue-100 text-blue-700",
  "Accepted": "bg-green-100 text-green-700",
  "Rejected": "bg-red-100 text-red-700",
  "Revised": "bg-amber-100 text-amber-700",
};

export default function Quotations() {
  const [quotes, setQuotes] = useState([]);
  const [events, setEvents] = useState([]);
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [brand, setBrand] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingQuote, setEditingQuote] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [showBrandSettings, setShowBrandSettings] = useState(false);

  const load = async () => {
    const [qData, eData, lData, uData, bData] = await Promise.all([
      base44.entities.Quotation.list("-created_date", 300),
      base44.entities.Event.list("-created_date", 200),
      base44.entities.Lead.list("-created_date", 200),
      base44.entities.User.list().catch(() => []),
      base44.entities.BrandSettings.list().catch(() => []),
    ]);
    setQuotes(qData);
    setEvents(eData);
    setLeads(lData);
    setUsers(uData);
    setBrand(bData[0] || null);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (data) => {
    let saved;
    if (editingQuote) {
      saved = await base44.entities.Quotation.update(editingQuote.id, data);
    } else {
      saved = await base44.entities.Quotation.create(data);
    }
    setShowForm(false);
    setEditingQuote(null);
    load();
    return saved;
  };

  const handleDuplicate = async (q) => {
    const newVersion = quotes.filter(x => x.event_id === q.event_id).reduce((m, x) => Math.max(m, x.version || 1), 1) + 1;
    await base44.entities.Quotation.create({
      ...q,
      id: undefined,
      created_date: undefined,
      updated_date: undefined,
      status: "Draft",
      version: newVersion,
      quote_number: q.quote_number ? `${q.quote_number}-COPY` : undefined,
      sent_date: undefined,
      accepted_at: undefined,
    });
    load();
  };

  const handleDelete = async (id) => {
    if (!id) return;
    setDeletingId(null);
    await base44.entities.Quotation.delete(id).catch(() => {});
    load();
  };

  const handleStatusUpdate = async (id, status) => {
    await base44.entities.Quotation.update(id, { status });
    load();
  };

  const handlePrint = (q) => {
    window.open(`/quote/${q.id}`, "_blank");
  };

  const filtered = quotes.filter(q => {
    const s = search.toLowerCase();
    const matchSearch = !s || q.client_name?.toLowerCase().includes(s) || q.event_name?.toLowerCase().includes(s) || q.quote_number?.toLowerCase().includes(s);
    const matchStatus = statusFilter === "all" || q.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: quotes.length,
    draft: quotes.filter(q => q.status === "Draft").length,
    sent: quotes.filter(q => q.status === "Sent").length,
    accepted: quotes.filter(q => q.status === "Accepted").length,
    totalValue: quotes.filter(q => q.status === "Accepted").reduce((sum, q) => sum + (q.total_amount || 0), 0),
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Quotations</h1>
          <p className="text-sm text-muted-foreground mt-1">Central repository for all client quotations</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowBrandSettings(true)} className="gap-2">
            <Settings className="h-4 w-4" /> Brand Settings
          </Button>
          <Button onClick={() => { setEditingQuote(null); setShowForm(true); }} className="gap-2">
            <Plus className="h-4 w-4" /> New Quotation
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total", value: stats.total, color: "text-foreground" },
          { label: "Draft", value: stats.draft, color: "text-gray-600" },
          { label: "Sent", value: stats.sent, color: "text-blue-600" },
          { label: "Accepted", value: stats.accepted, color: "text-green-600" },
        ].map(s => (
          <div key={s.label} className="rounded-xl bg-card border border-border p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by client, event, quote #..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {["Draft", "Sent", "Accepted", "Rejected", "Revised"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium">No quotations found</p>
          <Button className="mt-4" onClick={() => setShowForm(true)}>Create First Quotation</Button>
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[600px]">
            <thead>
              <tr className="bg-secondary/50 border-b border-border">
                <th className="text-left py-3 px-4 font-semibold text-xs text-muted-foreground uppercase tracking-wider">Quote #</th>
                <th className="text-left py-3 px-4 font-semibold text-xs text-muted-foreground uppercase tracking-wider">Client</th>
                <th className="text-left py-3 px-4 font-semibold text-xs text-muted-foreground uppercase tracking-wider hidden md:table-cell">Event</th>
                <th className="text-left py-3 px-4 font-semibold text-xs text-muted-foreground uppercase tracking-wider hidden md:table-cell">Amount</th>
                <th className="text-left py-3 px-4 font-semibold text-xs text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-xs text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Created</th>
                <th className="text-right py-3 px-4 font-semibold text-xs text-muted-foreground uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((q, i) => (
                <tr key={q.id} className={`border-b border-border/50 hover:bg-secondary/20 transition-colors ${i % 2 === 0 ? "bg-card" : "bg-background"}`}>
                  <td className="py-3 px-4">
                    <div>
                      <a href={`/quote/${q.id}`} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">{q.quote_number || `Quote v${q.version}`}</a>
                      <p className="text-xs text-muted-foreground">v{q.version || 1}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium">{q.client_name}</p>
                    {q.sent_to_email && <p className="text-xs text-muted-foreground">{q.sent_to_email}</p>}
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell">
                    {q.event_id ? (
                      <Link to={`/events/${q.event_id}`} className="text-xs text-primary hover:underline">{q.event_name}</Link>
                    ) : (
                      <span className="text-xs text-muted-foreground">{q.event_name || "—"}</span>
                    )}
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell">
                    {q.total_amount ? (
                      <div>
                        <p className="font-semibold">₹{Number(q.total_amount).toLocaleString("en-IN")}</p>
                        {q.gst_rate && <p className="text-xs text-muted-foreground">incl. {q.gst_rate}% GST</p>}
                      </div>
                    ) : "—"}
                  </td>
                  <td className="py-3 px-4">
                    <Select value={q.status} onValueChange={v => handleStatusUpdate(q.id, v)}>
                      <SelectTrigger className="h-7 text-xs w-24 border-0 bg-transparent p-0 focus:ring-0">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[q.status] || "bg-gray-100 text-gray-600"}`}>{q.status}</span>
                      </SelectTrigger>
                      <SelectContent>{["Draft","Sent","Accepted","Rejected","Revised"].map(s=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </td>
                  <td className="py-3 px-4 hidden lg:table-cell text-xs text-muted-foreground">
                    {q.created_date ? format(new Date(q.created_date), "MMM d, yyyy") : "—"}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <a href={`/quote/${q.id}`} target="_blank" rel="noreferrer">
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="View"><Eye className="h-3.5 w-3.5" /></Button>
                      </a>
                      <Button variant="ghost" size="icon" className="h-7 w-7" title="Edit" onClick={() => { setEditingQuote(q); setShowForm(true); }}>
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" title="Duplicate" onClick={() => handleDuplicate(q)}>
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" title="Delete" onClick={() => setDeletingId(q.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      <Dialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete Quotation?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setDeletingId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => handleDelete(deletingId)}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Form */}
      <QuotationForm
        open={showForm}
        onOpenChange={setShowForm}
        quote={editingQuote}
        events={events}
        leads={leads}
        users={users}
        brand={brand}
        onSave={handleSave}
        allQuotes={quotes}
      />

      <BrandSettingsDialog
        open={showBrandSettings}
        onOpenChange={setShowBrandSettings}
        brand={brand}
        onSaved={load}
      />
    </div>
  );
}