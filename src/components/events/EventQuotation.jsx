import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Send, FileText, Clock, CheckCircle2, XCircle, Eye, Copy, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import StatusBadge from "../StatusBadge";
import CurrencyDisplay from "../CurrencyDisplay";

const DEFAULT_TC = `1. This quotation is valid for 15 days from the date of issue.
2. 50% advance payment required to confirm booking.
3. Balance payment due 7 days before the event date.
4. Cancellation charges apply as per our cancellation policy.
5. All prices are inclusive of applicable taxes unless stated otherwise.
6. Sajawat by Genda Phool reserves the right to modify services subject to availability.`;

const STATUS_ICONS = {
  "Draft": Clock,
  "Sent": Send,
  "Accepted": CheckCircle2,
  "Rejected": XCircle,
  "Revised": FileText,
};

// Parse pasted TSV (Tab Separated Values from Excel) into a table structure
function parsePastedTable(text) {
  if (!text.trim()) return [];
  return text.trim().split("\n").map(row => row.split("\t").map(cell => cell.trim()));
}

// Render parsed table data as HTML table for preview
function TablePreview({ data }) {
  if (!data || data.length === 0) return null;
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-primary/10">
            {data[0].map((cell, i) => (
              <th key={i} className="text-left py-2 px-3 font-semibold text-foreground border-b border-border">{cell}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.slice(1).map((row, ri) => (
            <tr key={ri} className={ri % 2 === 0 ? "bg-background" : "bg-secondary/30"}>
              {row.map((cell, ci) => (
                <td key={ci} className="py-2 px-3 border-b border-border/50">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function EventQuotation({ event }) {
  const [quotes, setQuotes] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showPreview, setShowPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [pastedRaw, setPastedRaw] = useState("");
  const [form, setForm] = useState({
    quote_number: "",
    valid_until: "",
    total_amount: "",
    table_data: "",
    notes: "",
    terms_conditions: DEFAULT_TC,
    sent_to_email: event?.client_email || "",
    prepared_by: "",
  });

  const load = async () => {
    const [qData, uData] = await Promise.all([
      base44.entities.Quotation.filter({ event_id: event.id }),
      base44.entities.User.list().catch(() => []),
    ]);
    setQuotes(qData.sort((a, b) => b.version - a.version));
    setUsers(uData);
  };

  useEffect(() => { load(); }, [event.id]);

  const openNew = () => {
    const nextVersion = quotes.length > 0 ? Math.max(...quotes.map(q => q.version || 1)) + 1 : 1;
    const qNum = `${event.event_name?.slice(0, 3).toUpperCase().replace(/\s/g, "")}${nextVersion}-${new Date().getFullYear()}`;
    setForm({
      quote_number: qNum,
      valid_until: "",
      total_amount: event.total_event_value || "",
      table_data: "",
      notes: "",
      terms_conditions: DEFAULT_TC,
      sent_to_email: event.client_email || "",
      prepared_by: "",
    });
    setPastedRaw("");
    setShowForm(true);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    setPastedRaw(text);
    setForm(f => ({ ...f, table_data: text }));
  };

  const handleSave = async (andSend = false) => {
    setSaving(true);
    const nextVersion = quotes.length > 0 ? Math.max(...quotes.map(q => q.version || 1)) + 1 : 1;
    const quote = await base44.entities.Quotation.create({
      ...form,
      event_id: event.id,
      event_name: event.event_name,
      client_name: event.client_name,
      version: nextVersion,
      total_amount: form.total_amount ? Number(form.total_amount) : undefined,
      status: andSend ? "Sent" : "Draft",
      sent_date: andSend ? new Date().toISOString() : undefined,
    });

    if (andSend && form.sent_to_email) {
      setSending(true);
      const tableRows = parsePastedTable(form.table_data);
      const tableHtml = tableRows.length > 0
        ? `<table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:13px;">
            <thead style="background:#f3f0ff;"><tr>${tableRows[0].map(h => `<th style="text-align:left;padding:8px 12px;">${h}</th>`).join("")}</tr></thead>
            <tbody>${tableRows.slice(1).map((row, ri) => `<tr style="background:${ri%2===0?"#fff":"#fafafa"}">${row.map(c => `<td style="padding:8px 12px;">${c}</td>`).join("")}</tr>`).join("")}</tbody>
           </table>` : "<p><em>No table data provided.</em></p>";

      const emailBody = `
<div style="font-family:Arial,sans-serif;max-width:700px;margin:0 auto;color:#222;">
  <!-- HEADER -->
  <div style="background:linear-gradient(135deg,#4f3cc9,#7c5cbf);padding:32px 40px;border-radius:12px 12px 0 0;text-align:center;">
    <h1 style="color:#fff;margin:0;font-size:28px;font-weight:700;letter-spacing:1px;">Sajawat</h1>
    <p style="color:rgba(255,255,255,0.8);margin:4px 0 0;font-size:13px;">by Genda Phool · Crafting Memories</p>
  </div>
  <!-- CLIENT DETAILS -->
  <div style="background:#fafafa;padding:24px 40px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;">
    <table width="100%"><tr>
      <td><p style="margin:0;font-size:13px;color:#666;">Prepared for</p><p style="margin:4px 0 0;font-size:16px;font-weight:600;">${event.client_name}</p>${event.client_phone ? `<p style="margin:2px 0;font-size:13px;color:#666;">${event.client_phone}</p>` : ""}${event.client_email ? `<p style="margin:2px 0;font-size:13px;color:#666;">${event.client_email}</p>` : ""}</td>
      <td align="right"><p style="margin:0;font-size:13px;color:#666;">Quotation No.</p><p style="margin:4px 0 0;font-size:16px;font-weight:600;">${form.quote_number || "—"}</p><p style="margin:2px 0;font-size:13px;color:#666;">Version ${nextVersion}</p>${form.valid_until ? `<p style="margin:2px 0;font-size:13px;color:#e55;">Valid until: ${form.valid_until}</p>` : ""}</td>
    </tr></table>
    <hr style="margin:16px 0;border:none;border-top:1px solid #e5e7eb;">
    <p style="margin:0;font-size:13px;color:#666;">Event: <strong>${event.event_name}</strong>${event.start_date ? ` · ${event.start_date}` : ""}${event.venue ? ` · ${event.venue}` : ""}</p>
  </div>
  <!-- TABLE -->
  <div style="padding:24px 40px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;">
    ${tableHtml}
    ${form.total_amount ? `<p style="text-align:right;margin-top:16px;font-size:16px;font-weight:700;">Total: ₹${Number(form.total_amount).toLocaleString("en-IN")}</p>` : ""}
  </div>
  ${form.notes ? `<div style="padding:0 40px 16px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;"><p style="font-size:13px;color:#666;"><strong>Notes:</strong> ${form.notes}</p></div>` : ""}
  <!-- FOOTER T&C -->
  <div style="background:#f9f9f9;padding:24px 40px;border:1px solid #e5e7eb;border-radius:0 0 12px 12px;">
    <p style="font-size:12px;font-weight:600;color:#555;margin-bottom:8px;text-transform:uppercase;letter-spacing:0.5px;">Terms & Conditions</p>
    <p style="font-size:12px;color:#777;white-space:pre-line;">${form.terms_conditions}</p>
    <hr style="margin:16px 0;border:none;border-top:1px solid #e5e7eb;">
    <p style="font-size:12px;color:#999;text-align:center;">Sajawat by Genda Phool · events@sajawat.com · +91 XXXXXXXXXX</p>
  </div>
</div>`;

      await base44.integrations.Core.SendEmail({
        to: form.sent_to_email,
        subject: `Quotation ${form.quote_number || ""} for ${event.event_name} (v${nextVersion})`,
        body: emailBody,
      });
      setSending(false);
    }

    setSaving(false);
    setShowForm(false);
    load();
  };

  const handleStatusUpdate = async (quote, status) => {
    await base44.entities.Quotation.update(quote.id, { status });
    load();
  };

  const tableRows = parsePastedTable(pastedRaw || form.table_data || "");

  const STATUS_COLOR = {
    "Draft": "bg-gray-100 text-gray-600",
    "Sent": "bg-blue-100 text-blue-700",
    "Accepted": "bg-green-100 text-green-700",
    "Rejected": "bg-red-100 text-red-700",
    "Revised": "bg-amber-100 text-amber-700",
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold">Quotations ({quotes.length})</h3>
          <p className="text-xs text-muted-foreground">Revision history & email delivery</p>
        </div>
        <Button size="sm" onClick={openNew} className="gap-1">
          <Plus className="h-3.5 w-3.5" /> New Quotation
        </Button>
      </div>

      {quotes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium">No quotations yet</p>
          <p className="text-xs text-muted-foreground mt-1">Create a quote and send it directly to the client</p>
          <Button size="sm" className="mt-4" onClick={openNew}>Create First Quote</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {quotes.map(q => {
            const Icon = STATUS_ICONS[q.status] || FileText;
            const isExpanded = expandedId === q.id;
            const rows = parsePastedTable(q.table_data || "");
            return (
              <div key={q.id} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="flex items-center gap-3 p-4">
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
                      {q.total_amount && <span><CurrencyDisplay amount={q.total_amount} /></span>}
                      {q.valid_until && <span>Valid till {q.valid_until}</span>}
                      {q.sent_date && <span>Sent {format(new Date(q.sent_date), "MMM d, yyyy")}</span>}
                      {q.prepared_by && <span>by {q.prepared_by}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {q.status === "Draft" && (
                      <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={async () => {
                        setSending(true);
                        // Resend logic — mark as sent
                        await base44.entities.Quotation.update(q.id, { status: "Sent", sent_date: new Date().toISOString() });
                        setSending(false);
                        load();
                      }}>
                        <Send className="h-3 w-3" /> Send
                      </Button>
                    )}
                    <Select value={q.status} onValueChange={v => handleStatusUpdate(q, v)}>
                      <SelectTrigger className="h-7 text-xs w-28"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["Draft", "Sent", "Accepted", "Rejected", "Revised"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setExpandedId(isExpanded ? null : q.id)}>
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                {isExpanded && (
                  <div className="border-t border-border p-4 bg-secondary/10 space-y-3">
                    {rows.length > 0 && <TablePreview data={rows} />}
                    {q.notes && <p className="text-xs text-muted-foreground"><strong>Notes:</strong> {q.notes}</p>}
                    {q.terms_conditions && (
                      <div className="text-xs text-muted-foreground bg-background rounded p-3 border border-border">
                        <p className="font-semibold mb-1">Terms & Conditions</p>
                        <p className="whitespace-pre-line">{q.terms_conditions}</p>
                      </div>
                    )}
                    {q.sent_to_email && <p className="text-xs text-muted-foreground">📧 Sent to: {q.sent_to_email}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Quote Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">New Quotation — {event.event_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Header info */}
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Quote Number</Label><Input value={form.quote_number} onChange={e => setForm(f => ({ ...f, quote_number: e.target.value }))} /></div>
              <div><Label>Valid Until</Label><Input type="date" value={form.valid_until} onChange={e => setForm(f => ({ ...f, valid_until: e.target.value }))} /></div>
              <div><Label>Total Amount (₹)</Label><Input type="number" value={form.total_amount} onChange={e => setForm(f => ({ ...f, total_amount: e.target.value }))} /></div>
            </div>

            {/* Customer details preview */}
            <div className="rounded-lg bg-primary/5 border border-primary/20 p-3 text-sm">
              <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">Customer Details</p>
              <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                <span><strong>Client:</strong> {event.client_name}</span>
                <span><strong>Event:</strong> {event.event_name}</span>
                {event.client_phone && <span><strong>Phone:</strong> {event.client_phone}</span>}
                {event.client_email && <span><strong>Email:</strong> {event.client_email}</span>}
                {event.start_date && <span><strong>Date:</strong> {event.start_date}</span>}
                {event.venue && <span><strong>Venue:</strong> {event.venue}</span>}
              </div>
            </div>

            {/* Excel paste area */}
            <div>
              <Label>Quote Table <span className="text-muted-foreground font-normal">(paste directly from Excel/Google Sheets)</span></Label>
              <div className="mt-1 relative">
                <textarea
                  className="w-full h-32 rounded-lg border border-border bg-secondary/30 px-3 py-2 text-sm font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                  placeholder="Click here and paste from Excel (Ctrl+V / Cmd+V). Columns will be tab-separated automatically."
                  value={pastedRaw}
                  onChange={e => { setPastedRaw(e.target.value); setForm(f => ({ ...f, table_data: e.target.value })); }}
                  onPaste={handlePaste}
                />
                {pastedRaw && (
                  <button onClick={() => { setPastedRaw(""); setForm(f => ({ ...f, table_data: "" })); }}
                    className="absolute top-2 right-2 text-xs text-muted-foreground hover:text-destructive">Clear</button>
                )}
              </div>
              {tableRows.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-muted-foreground mb-1.5">Preview ({tableRows.length} rows × {tableRows[0]?.length} columns)</p>
                  <TablePreview data={tableRows} />
                </div>
              )}
            </div>

            <div><Label>Additional Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} placeholder="Inclusions, exclusions, special remarks..." /></div>

            <div><Label>Terms & Conditions</Label><Textarea value={form.terms_conditions} onChange={e => setForm(f => ({ ...f, terms_conditions: e.target.value }))} rows={5} /></div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Send To Email</Label>
                <Input value={form.sent_to_email} onChange={e => setForm(f => ({ ...f, sent_to_email: e.target.value }))} placeholder="client@email.com" />
              </div>
              <div>
                <Label>Prepared By</Label>
                {users.length > 0 ? (
                  <Select value={form.prepared_by} onValueChange={v => setForm(f => ({ ...f, prepared_by: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>{users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                ) : (
                  <Input value={form.prepared_by} onChange={e => setForm(f => ({ ...f, prepared_by: e.target.value }))} />
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="button" variant="outline" disabled={saving} onClick={() => handleSave(false)}>
                {saving ? "Saving..." : "Save as Draft"}
              </Button>
              <Button type="button" disabled={saving || sending || !form.sent_to_email} onClick={() => handleSave(true)} className="gap-1.5">
                <Send className="h-3.5 w-3.5" />
                {sending ? "Sending..." : saving ? "Saving..." : "Save & Send Email"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}