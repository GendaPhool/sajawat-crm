import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Send, FileText, Clock, CheckCircle2, XCircle, ChevronDown, ChevronUp, Link2, MessageCircle, Image } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import CurrencyDisplay from "../CurrencyDisplay";

const DEFAULT_TC = `1. This quotation is valid for 15 days from the date of issue.
2. 50% advance payment required to confirm booking.
3. Balance payment due 7 days before the event date.
4. Cancellation charges apply as per our cancellation policy.
5. All prices are inclusive of applicable taxes unless stated otherwise.
6. Sajawat by Genda Phool reserves the right to modify services subject to availability.`;

const STATUS_ICONS = { "Draft": Clock, "Sent": Send, "Accepted": CheckCircle2, "Rejected": XCircle, "Revised": FileText };
const STATUS_COLOR = { "Draft": "bg-gray-100 text-gray-600", "Sent": "bg-blue-100 text-blue-700", "Accepted": "bg-green-100 text-green-700", "Rejected": "bg-red-100 text-red-700", "Revised": "bg-amber-100 text-amber-700" };

function parsePastedTable(text) {
  if (!text || !text.trim()) return [];
  return text.trim().split("\n").map(row => row.split("\t").map(cell => cell.trim()));
}

function TablePreview({ data }) {
  if (!data || data.length === 0) return null;
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead><tr className="bg-primary/10">{data[0].map((cell, i) => <th key={i} className="text-left py-2 px-3 font-semibold border-b border-border">{cell}</th>)}</tr></thead>
        <tbody>{data.slice(1).map((row, ri) => <tr key={ri} className={ri % 2 === 0 ? "bg-background" : "bg-secondary/30"}>{row.map((cell, ci) => <td key={ci} className="py-2 px-3 border-b border-border/50">{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function getQuoteUrl(quoteId) {
  return `${window.location.origin}/quote/${quoteId}`;
}

export default function EventQuotation({ event }) {
  const [quotes, setQuotes] = useState([]);
  const [users, setUsers] = useState([]);
  const [brand, setBrand] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [pastedRaw, setPastedRaw] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [showBrandSettings, setShowBrandSettings] = useState(false);
  const [brandForm, setBrandForm] = useState({ logo_url: "", company_name: "Sajawat", tagline: "by Genda Phool · Crafting Memories", email: "events@sajawat.com", phone: "+91 XXXXXXXXXX", address: "", gst_number: "", default_tc: "" });
  const [logoUploading, setLogoUploading] = useState(false);
  const [form, setForm] = useState({ quote_number: "", valid_until: "", subtotal: "", gst_rate: 18, table_data: "", notes: "", terms_conditions: DEFAULT_TC, sent_to_email: event?.client_email || "", prepared_by: "" });

  const gstAmount = form.subtotal ? Math.round(Number(form.subtotal) * (Number(form.gst_rate) / 100)) : 0;
  const totalAmount = form.subtotal ? Number(form.subtotal) + gstAmount : 0;

  const load = async () => {
    const [qData, uData, bData] = await Promise.all([
      base44.entities.Quotation.filter({ event_id: event.id }),
      base44.entities.User.list().catch(() => []),
      base44.entities.BrandSettings.list().catch(() => []),
    ]);
    setQuotes(qData.sort((a, b) => (b.version || 1) - (a.version || 1)));
    setUsers(uData);
    if (bData[0]) { setBrand(bData[0]); setBrandForm({ logo_url: bData[0].logo_url || "", company_name: bData[0].company_name || "Sajawat", tagline: bData[0].tagline || "by Genda Phool · Crafting Memories", email: bData[0].email || "events@sajawat.com", phone: bData[0].phone || "+91 XXXXXXXXXX", address: bData[0].address || "", gst_number: bData[0].gst_number || "", default_tc: bData[0].default_tc || "" }); }
  };

  useEffect(() => { load(); }, [event.id]);

  const openNew = () => {
    const nextVersion = quotes.length > 0 ? Math.max(...quotes.map(q => q.version || 1)) + 1 : 1;
    setForm({ quote_number: `${event.event_name?.slice(0, 3).toUpperCase().replace(/\s/g, "")}${nextVersion}-${new Date().getFullYear()}`, valid_until: "", subtotal: event.total_event_value || "", gst_rate: 18, table_data: "", notes: "", terms_conditions: DEFAULT_TC, sent_to_email: event.client_email || "", prepared_by: "" });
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
    const gst = form.subtotal ? Math.round(Number(form.subtotal) * (Number(form.gst_rate) / 100)) : 0;
    const total = form.subtotal ? Number(form.subtotal) + gst : 0;

    const quote = await base44.entities.Quotation.create({
      ...form,
      event_id: event.id,
      event_name: event.event_name,
      client_name: event.client_name,
      version: nextVersion,
      subtotal: form.subtotal ? Number(form.subtotal) : undefined,
      gst_amount: gst || undefined,
      total_amount: total || undefined,
      status: andSend ? "Sent" : "Draft",
      sent_date: andSend ? new Date().toISOString() : undefined,
    });

    if (andSend && form.sent_to_email) {
      setSending(true);
      const quoteUrl = getQuoteUrl(quote.id);
      const tableRows = parsePastedTable(form.table_data);
      const tableHtml = tableRows.length > 0
        ? `<table border="1" cellpadding="8" cellspacing="0" style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:13px;">
            <thead style="background:#eef2ff;"><tr>${tableRows[0].map(h => `<th style="text-align:left;padding:8px 12px;color:#3730a3;">${h}</th>`).join("")}</tr></thead>
            <tbody>${tableRows.slice(1).map((row, ri) => `<tr style="background:${ri%2===0?"#fff":"#fafafa"}">${row.map(c => `<td style="padding:8px 12px;">${c}</td>`).join("")}</tr>`).join("")}</tbody>
           </table>` : "";

      const companyName = brand?.company_name || "Sajawat";
      const emailBody = `<div style="font-family:Arial,sans-serif;max-width:700px;margin:0 auto;color:#222;">
  <div style="background:linear-gradient(135deg,#4338ca,#7c3aed);padding:32px 40px;border-radius:12px 12px 0 0;text-align:center;">
    ${brand?.logo_url ? `<img src="${brand.logo_url}" style="height:60px;margin-bottom:12px;object-fit:contain;" />` : ""}
    <h1 style="color:#fff;margin:0;font-size:26px;font-weight:700;">${companyName}</h1>
    <p style="color:rgba(255,255,255,0.8);margin:4px 0 0;font-size:13px;">${brand?.tagline || "by Genda Phool · Crafting Memories"}</p>
  </div>
  <div style="background:#fafafa;padding:24px 40px;border:1px solid #e5e7eb;border-top:none;">
    <table width="100%"><tr>
      <td><p style="margin:0;font-size:13px;color:#666;">Prepared for</p><p style="margin:4px 0 0;font-size:16px;font-weight:600;">${event.client_name}</p>${event.client_phone ? `<p style="margin:2px 0;font-size:13px;color:#666;">${event.client_phone}</p>` : ""}</td>
      <td align="right"><p style="margin:0;font-size:13px;color:#666;">Quotation No.</p><p style="margin:4px 0 0;font-size:16px;font-weight:600;">${form.quote_number}</p><p style="margin:2px 0;font-size:13px;color:#666;">v${nextVersion}</p>${form.valid_until ? `<p style="margin:4px 0 0;font-size:12px;color:#dc2626;">Valid until: ${form.valid_until}</p>` : ""}</td>
    </tr></table>
    <p style="margin:12px 0 0;font-size:13px;color:#666;">Event: <strong>${event.event_name}</strong>${event.start_date ? ` · ${event.start_date}` : ""}${event.venue ? ` · ${event.venue}` : ""}</p>
  </div>
  <div style="padding:24px 40px;border:1px solid #e5e7eb;border-top:none;">
    ${tableHtml}
    <div style="margin-top:16px;text-align:right;">
      ${form.subtotal ? `<p style="margin:4px 0;font-size:13px;color:#666;">Subtotal: ₹${Number(form.subtotal).toLocaleString("en-IN")}</p>` : ""}
      ${gst ? `<p style="margin:4px 0;font-size:13px;color:#666;">GST (${form.gst_rate}%): ₹${gst.toLocaleString("en-IN")}</p>` : ""}
      ${total ? `<p style="margin:8px 0 0;font-size:16px;font-weight:700;color:#4338ca;">Total: ₹${total.toLocaleString("en-IN")}</p>` : ""}
    </div>
  </div>
  ${form.notes ? `<div style="padding:0 40px 16px;border:1px solid #e5e7eb;border-top:none;"><p style="font-size:13px;color:#666;background:#fffbeb;padding:10px;border-radius:6px;"><strong>Notes:</strong> ${form.notes}</p></div>` : ""}
  <div style="padding:20px 40px;background:#f0f4ff;border:1px solid #e5e7eb;border-top:none;text-align:center;">
    <p style="font-size:13px;color:#374151;margin-bottom:12px;">Click below to view your full quotation and accept it online:</p>
    <a href="${quoteUrl}" style="display:inline-block;background:#4338ca;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">View & Accept Quotation →</a>
  </div>
  <div style="padding:24px 40px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:0 0 12px 12px;">
    <p style="font-size:11px;font-weight:600;color:#6b7280;margin-bottom:8px;text-transform:uppercase;">Terms & Conditions</p>
    <p style="font-size:11px;color:#9ca3af;white-space:pre-line;">${form.terms_conditions}</p>
    <hr style="margin:12px 0;border:none;border-top:1px solid #e5e7eb;">
    <p style="font-size:11px;color:#9ca3af;text-align:center;">${companyName} · ${brand?.email || "events@sajawat.com"} · ${brand?.phone || "+91 XXXXXXXXXX"}</p>
  </div>
</div>`;

      await base44.integrations.Core.SendEmail({ to: form.sent_to_email, subject: `Quotation ${form.quote_number} for ${event.event_name} (v${nextVersion})`, body: emailBody });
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

  const copyLink = (quoteId) => {
    navigator.clipboard.writeText(getQuoteUrl(quoteId));
    setCopiedId(quoteId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const shareWhatsApp = (q) => {
    const url = getQuoteUrl(q.id);
    const msg = encodeURIComponent(`Hi ${q.client_name},\n\nPlease find your quotation for *${q.event_name}* (${q.quote_number}) below:\n\n${url}\n\nYou can view and accept the quotation online. Please feel free to reach out for any questions.`);
    window.open(`https://wa.me/?text=${msg}`, "_blank");
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setBrandForm(f => ({ ...f, logo_url: file_url }));
    setLogoUploading(false);
  };

  const handleSaveBrand = async () => {
    if (brand) { await base44.entities.BrandSettings.update(brand.id, brandForm); }
    else { await base44.entities.BrandSettings.create(brandForm); }
    setShowBrandSettings(false);
    load();
  };

  const tableRows = parsePastedTable(pastedRaw || form.table_data || "");

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h3 className="text-sm font-semibold">Quotations ({quotes.length})</h3>
          <p className="text-xs text-muted-foreground">Revision history · shareable links · email delivery</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setShowBrandSettings(true)} className="gap-1 text-xs">
            <Image className="h-3.5 w-3.5" /> Brand Settings
          </Button>
          <Button size="sm" onClick={openNew} className="gap-1">
            <Plus className="h-3.5 w-3.5" /> New Quotation
          </Button>
        </div>
      </div>

      {quotes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium">No quotations yet</p>
          <Button size="sm" className="mt-4" onClick={openNew}>Create First Quote</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {quotes.map(q => {
            const Icon = STATUS_ICONS[q.status] || FileText;
            const isExpanded = expandedId === q.id;
            const rows = parsePastedTable(q.table_data || "");
            const quoteUrl = getQuoteUrl(q.id);
            return (
              <div key={q.id} className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="flex items-center gap-3 p-4 flex-wrap">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold">{q.quote_number || `Quote v${q.version}`}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[q.status] || "bg-gray-100 text-gray-600"}`}>{q.status}</span>
                      <span className="text-xs text-muted-foreground">v{q.version}</span>
                      {q.status === "Accepted" && q.accepted_at && <span className="text-xs text-green-600">✓ Accepted {format(new Date(q.accepted_at), "MMM d")}</span>}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground flex-wrap">
                      {q.total_amount && <span>₹{Number(q.total_amount).toLocaleString("en-IN")}{q.gst_rate ? ` (incl. ${q.gst_rate}% GST)` : ""}</span>}
                      {q.valid_until && <span>Valid till {q.valid_until}</span>}
                      {q.sent_date && <span>Sent {format(new Date(q.sent_date), "MMM d, yyyy")}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    {/* View link */}
                    <a href={quoteUrl} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="outline" className="gap-1 text-xs h-7">View</Button>
                    </a>
                    {/* Copy link */}
                    <Button size="sm" variant="outline" className="gap-1 text-xs h-7" onClick={() => copyLink(q.id)}>
                      <Link2 className="h-3 w-3" /> {copiedId === q.id ? "Copied!" : "Copy Link"}
                    </Button>
                    {/* WhatsApp */}
                    <Button size="sm" variant="outline" className="gap-1 text-xs h-7 text-green-600 border-green-200" onClick={() => shareWhatsApp(q)}>
                      <MessageCircle className="h-3 w-3" /> WhatsApp
                    </Button>
                    <Select value={q.status} onValueChange={v => handleStatusUpdate(q, v)}>
                      <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
                      <SelectContent>{["Draft", "Sent", "Accepted", "Rejected", "Revised"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setExpandedId(isExpanded ? null : q.id)}>
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                {isExpanded && (
                  <div className="border-t border-border p-4 bg-secondary/10 space-y-3">
                    {rows.length > 0 && <TablePreview data={rows} />}
                    <div className="flex gap-4 text-xs text-muted-foreground flex-wrap">
                      {q.subtotal && <span>Subtotal: ₹{Number(q.subtotal).toLocaleString("en-IN")}</span>}
                      {q.gst_amount && <span>GST ({q.gst_rate}%): ₹{Number(q.gst_amount).toLocaleString("en-IN")}</span>}
                      {q.total_amount && <span className="font-semibold text-foreground">Total: ₹{Number(q.total_amount).toLocaleString("en-IN")}</span>}
                    </div>
                    {q.notes && <p className="text-xs text-muted-foreground"><strong>Notes:</strong> {q.notes}</p>}
                    {q.terms_conditions && <div className="text-xs text-muted-foreground bg-background rounded p-3 border border-border whitespace-pre-line">{q.terms_conditions}</div>}
                    {q.sent_to_email && <p className="text-xs text-muted-foreground">📧 {q.sent_to_email}</p>}
                    <div className="pt-1">
                      <a href={quoteUrl} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline break-all">{quoteUrl}</a>
                    </div>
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
          <DialogHeader><DialogTitle className="font-display">New Quotation — {event.event_name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Quote Number</Label><Input value={form.quote_number} onChange={e => setForm(f => ({ ...f, quote_number: e.target.value }))} /></div>
              <div><Label>Valid Until</Label><Input type="date" value={form.valid_until} onChange={e => setForm(f => ({ ...f, valid_until: e.target.value }))} /></div>
            </div>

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

            {/* Excel paste */}
            <div>
              <Label>Quote Table <span className="text-muted-foreground font-normal">(paste from Excel/Google Sheets)</span></Label>
              <div className="mt-1 relative">
                <textarea
                  className="w-full h-28 rounded-lg border border-border bg-secondary/30 px-3 py-2 text-sm font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                  placeholder="Click here and paste from Excel (Ctrl+V). Tab-separated values are parsed automatically."
                  value={pastedRaw}
                  onChange={e => { setPastedRaw(e.target.value); setForm(f => ({ ...f, table_data: e.target.value })); }}
                  onPaste={handlePaste}
                />
                {pastedRaw && <button onClick={() => { setPastedRaw(""); setForm(f => ({ ...f, table_data: "" })); }} className="absolute top-2 right-2 text-xs text-muted-foreground hover:text-destructive">Clear</button>}
              </div>
              {tableRows.length > 0 && <div className="mt-2"><TablePreview data={tableRows} /></div>}
            </div>

            {/* GST + Subtotal */}
            <div className="grid grid-cols-3 gap-3 rounded-lg bg-secondary/30 p-3">
              <div>
                <Label>Subtotal (₹)</Label>
                <Input type="number" value={form.subtotal} onChange={e => setForm(f => ({ ...f, subtotal: e.target.value }))} placeholder="0" />
              </div>
              <div>
                <Label>GST Rate (%)</Label>
                <Input type="number" value={form.gst_rate} onChange={e => setForm(f => ({ ...f, gst_rate: Number(e.target.value) }))} />
              </div>
              <div>
                <Label>Total (auto)</Label>
                <div className="h-9 flex items-center px-3 rounded-md border border-border bg-background text-sm font-semibold text-primary">
                  {totalAmount > 0 ? `₹${totalAmount.toLocaleString("en-IN")}` : "—"}
                </div>
                {gstAmount > 0 && <p className="text-xs text-muted-foreground mt-1">+ ₹{gstAmount.toLocaleString("en-IN")} GST</p>}
              </div>
            </div>

            <div><Label>Additional Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} placeholder="Inclusions, exclusions, special remarks..." /></div>
            <div><Label>Terms & Conditions</Label><Textarea value={form.terms_conditions} onChange={e => setForm(f => ({ ...f, terms_conditions: e.target.value }))} rows={4} /></div>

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
                ) : <Input value={form.prepared_by} onChange={e => setForm(f => ({ ...f, prepared_by: e.target.value }))} />}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="button" variant="outline" disabled={saving} onClick={() => handleSave(false)}>{saving ? "Saving..." : "Save as Draft"}</Button>
              <Button type="button" disabled={saving || sending || !form.sent_to_email} onClick={() => handleSave(true)} className="gap-1.5">
                <Send className="h-3.5 w-3.5" /> {sending ? "Sending..." : saving ? "Saving..." : "Save & Send Email"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Brand Settings Dialog */}
      <Dialog open={showBrandSettings} onOpenChange={setShowBrandSettings}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Brand / Header Settings</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Company Logo</Label>
              <div className="mt-1 flex items-center gap-3">
                {brandForm.logo_url && <img src={brandForm.logo_url} alt="logo" className="h-12 w-12 object-contain rounded border border-border" />}
                <label className="cursor-pointer">
                  <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-sm hover:bg-secondary">
                    <Image className="h-4 w-4" /> {logoUploading ? "Uploading..." : "Upload Logo"}
                  </div>
                </label>
              </div>
            </div>
            <div><Label>Company Name</Label><Input value={brandForm.company_name} onChange={e => setBrandForm(f => ({ ...f, company_name: e.target.value }))} /></div>
            <div><Label>Tagline</Label><Input value={brandForm.tagline} onChange={e => setBrandForm(f => ({ ...f, tagline: e.target.value }))} /></div>
            <div><Label>Contact Email</Label><Input value={brandForm.email} onChange={e => setBrandForm(f => ({ ...f, email: e.target.value }))} /></div>
            <div><Label>Contact Phone</Label><Input value={brandForm.phone} onChange={e => setBrandForm(f => ({ ...f, phone: e.target.value }))} /></div>
            <div><Label>Company Address</Label><Input value={brandForm.address} onChange={e => setBrandForm(f => ({ ...f, address: e.target.value }))} placeholder="Full address for quotation footer" /></div>
            <div><Label>GST Number</Label><Input value={brandForm.gst_number} onChange={e => setBrandForm(f => ({ ...f, gst_number: e.target.value }))} placeholder="GST registration number" /></div>
            <div>
              <Label>Default Terms & Conditions</Label>
              <textarea value={brandForm.default_tc} onChange={e => setBrandForm(f => ({ ...f, default_tc: e.target.value }))} rows={4} placeholder="These will auto-apply to all new quotations..." className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring mt-1 resize-none" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowBrandSettings(false)}>Cancel</Button>
              <Button onClick={handleSaveBrand}>Save Brand</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}