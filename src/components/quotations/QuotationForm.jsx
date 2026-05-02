import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, Send, Mail, MessageCircle, Link2, Download, BookTemplate, Sparkles } from "lucide-react";
import VoiceInput from "../VoiceInput";
import { base44 } from "@/api/base44Client";
import QuotationTemplateDialog from "./QuotationTemplateDialog";

const DEFAULT_TC = `1. This quotation is valid for 15 days from the date of issue.
2. 50% advance payment required to confirm booking.
3. Balance payment due 7 days before the event date.
4. Cancellation charges apply as per our cancellation policy.
5. All prices are inclusive of applicable taxes unless stated otherwise.`;

const EMPTY_ITEM = { particulars: "", details: "", quantity: 1, rate: 0, discount: 0, gst: 18, line_total: 0 };

function parsePastedTable(text) {
  if (!text || !text.trim()) return [];
  return text.trim().split("\n").map(row => row.split("\t").map(cell => cell.trim()));
}

function calcLineTotal(item) {
  const base = Number(item.quantity || 0) * Number(item.rate || 0);
  const afterDiscount = base * (1 - (Number(item.discount || 0) / 100));
  const withGst = afterDiscount * (1 + (Number(item.gst || 0) / 100));
  return Math.round(withGst);
}

function getQuoteUrl(quoteId) {
  return `${window.location.origin}/quote/${quoteId}`;
}

export default function QuotationForm({ open, onOpenChange, quote, events = [], leads = [], users = [], brand, onSave, allQuotes = [], preselectedEvent = null }) {
  const [mode, setMode] = useState("manual");
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [pastedRaw, setPastedRaw] = useState("");
  const [eventSearch, setEventSearch] = useState("");
  const [showEventDrop, setShowEventDrop] = useState(false);
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [savedQuoteId, setSavedQuoteId] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [form, setForm] = useState({
    quote_number: "", valid_until: "", client_name: "", company_name: "", gst_number: "",
    billing_address: "", event_id: "", event_name: "", lead_id: "",
    gst_rate: 18, notes: "", terms_conditions: DEFAULT_TC, sent_to_email: "", prepared_by: "",
    status: "Draft", table_data: "", subtotal: "",
  });

  useEffect(() => {
    if (!open) return;

    // Auto-apply global T&C from brand settings
    const globalTC = brand?.default_tc || DEFAULT_TC;

    if (quote) {
      setForm({
        quote_number: quote.quote_number || "",
        valid_until: quote.valid_until || "",
        client_name: quote.client_name || "",
        company_name: quote.company_name || "",
        gst_number: quote.gst_number || "",
        billing_address: quote.billing_address || "",
        event_id: quote.event_id || "",
        event_name: quote.event_name || "",
        lead_id: quote.lead_id || "",
        gst_rate: quote.gst_rate ?? 18,
        notes: quote.notes || "",
        terms_conditions: quote.terms_conditions || globalTC,
        sent_to_email: quote.sent_to_email || "",
        prepared_by: quote.prepared_by || "",
        status: quote.status || "Draft",
        table_data: quote.table_data || "",
        subtotal: quote.subtotal || "",
      });
      setEventSearch(quote.event_name || "");
      if (quote.items_json) {
        try { setItems(JSON.parse(quote.items_json)); } catch { setItems([{ ...EMPTY_ITEM }]); }
      } else {
        setItems([{ ...EMPTY_ITEM }]);
      }
      setPastedRaw(quote.table_data || "");
      setMode(quote.table_data ? "paste" : "manual");
    } else {
      // Auto quote number
      const nextNum = String((allQuotes.length || 0) + 1).padStart(4, "0");
      const preEvent = preselectedEvent;
      setForm({
        quote_number: `QTN-${nextNum}`,
        valid_until: "",
        client_name: preEvent?.client_name || "",
        company_name: "",
        gst_number: "",
        billing_address: "",
        event_id: preEvent?.id || "",
        event_name: preEvent?.event_name || "",
        lead_id: "",
        gst_rate: 18,
        notes: "",
        terms_conditions: globalTC,
        sent_to_email: preEvent?.client_email || "",
        prepared_by: "",
        status: "Draft",
        table_data: "",
        subtotal: preEvent?.total_event_value || "",
      });
      setEventSearch(preEvent?.event_name || "");
      setItems([{ ...EMPTY_ITEM }]);
      setPastedRaw("");
      setMode("manual");
    }
  }, [open, quote]);

  const updateItem = (idx, field, value) => {
    setItems(prev => prev.map((item, i) => {
      if (i !== idx) return item;
      const updated = { ...item, [field]: value };
      updated.line_total = calcLineTotal(updated);
      return updated;
    }));
  };

  const addItem = () => setItems(prev => [...prev, { ...EMPTY_ITEM }]);
  const removeItem = (idx) => setItems(prev => prev.filter((_, i) => i !== idx));

  const subtotal = mode === "paste"
    ? Number(form.subtotal || 0)
    : items.reduce((sum, item) => {
        const base = Number(item.quantity || 0) * Number(item.rate || 0);
        return sum + base * (1 - (Number(item.discount || 0) / 100));
      }, 0);

  const totalDiscount = items.reduce((sum, item) => {
    const base = Number(item.quantity || 0) * Number(item.rate || 0);
    return sum + base * (Number(item.discount || 0) / 100);
  }, 0);

  const gstAmount = mode === "paste"
    ? Math.round(subtotal * (Number(form.gst_rate) / 100))
    : items.reduce((sum, item) => {
        const base = Number(item.quantity || 0) * Number(item.rate || 0);
        const afterDisc = base * (1 - (Number(item.discount || 0) / 100));
        return sum + afterDisc * (Number(item.gst || 0) / 100);
      }, 0);

  const totalAmount = subtotal + gstAmount;

  const handlePaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    setPastedRaw(text);
    setForm(f => ({ ...f, table_data: text }));
  };

  const handleEventSelect = (ev) => {
    setForm(f => ({ ...f, event_id: ev.id, event_name: ev.event_name, client_name: f.client_name || ev.client_name, sent_to_email: f.sent_to_email || ev.client_email || "" }));
    setEventSearch(ev.event_name);
    setShowEventDrop(false);
  };

  const filteredEvents = events.filter(e => e.event_name?.toLowerCase().includes(eventSearch.toLowerCase()));

  // Auto-suggest: gather all unique particulars from past quotes matching current event type
  const loadSuggestions = async () => {
    const allQuotesList = allQuotes.length > 0 ? allQuotes : await base44.entities.Quotation.list("-created_date", 50);
    const seen = new Map();
    allQuotesList.forEach(q => {
      try {
        const parsed = JSON.parse(q.items_json || "[]");
        parsed.forEach(item => {
          if (item.particulars && !seen.has(item.particulars)) {
            seen.set(item.particulars, { ...item, line_total: calcLineTotal(item) });
          }
        });
      } catch {}
    });
    setSuggestions([...seen.values()]);
    setShowSuggestions(true);
  };

  const applyTemplate = (template) => {
    try {
      const templateItems = JSON.parse(template.items_json || "[]");
      setItems(templateItems.length ? templateItems : [{ ...EMPTY_ITEM }]);
    } catch { setItems([{ ...EMPTY_ITEM }]); }
    setForm(f => ({
      ...f,
      gst_rate: template.gst_rate ?? f.gst_rate,
      notes: template.notes || f.notes,
      terms_conditions: template.terms_conditions || f.terms_conditions,
    }));
  };

  const addSuggestion = (item) => {
    setItems(prev => [...prev, { ...item, line_total: calcLineTotal(item) }]);
    setShowSuggestions(false);
  };

  const buildSaveData = (status) => {
    const nextVersion = quote
      ? (quote.version || 1)
      : (allQuotes.filter(q => q.event_id === form.event_id).reduce((m, q) => Math.max(m, q.version || 1), 0) + 1);
    return {
      ...form,
      version: nextVersion,
      items_json: mode === "manual" ? JSON.stringify(items) : (quote?.items_json || ""),
      subtotal: Math.round(subtotal),
      total_discount: Math.round(totalDiscount),
      gst_amount: Math.round(gstAmount),
      total_amount: Math.round(totalAmount),
      status,
      sent_date: status === "Sent" ? new Date().toISOString() : (quote?.sent_date),
    };
  };

  const handleSave = async (status = "Draft") => {
    setSaving(true);
    const data = buildSaveData(status);
    const saved = await onSave(data);
    setSaving(false);
    return saved;
  };

  const handleSendQuotation = async () => {
    const saved = await handleSave("Sent");
    setSavedQuoteId(saved?.id || editingId);
    setShowSendDialog(true);
  };

  // We need the ID for send options. For new quotes, onSave should return the record.
  const [editingId] = useState(quote?.id);
  const quoteId = savedQuoteId || quote?.id;
  const quoteUrl = quoteId ? getQuoteUrl(quoteId) : null;

  const sendEmail = async () => {
    if (!quoteUrl || !form.sent_to_email) return;
    const companyName = brand?.company_name || "Sajawat";
    const emailBody = `<div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;">
  <div style="background:linear-gradient(135deg,#fce7f3,#fbcfe8);padding:32px 40px;border-radius:12px 12px 0 0;text-align:center;">
    ${brand?.logo_url ? `<img src="${brand.logo_url}" style="height:60px;margin-bottom:12px;object-fit:contain;" />` : ""}
    <h1 style="color:#831843;margin:0;font-size:26px;">${companyName}</h1>
    <p style="color:#9d174d;margin:4px 0 0;font-size:13px;">${brand?.tagline || "by Genda Phool · Crafting Memories"}</p>
  </div>
  <div style="background:#fafafa;padding:24px 40px;border:1px solid #fce7f3;border-top:none;">
    <p style="font-size:15px;">Dear <strong>${form.client_name}</strong>,</p>
    <p style="font-size:14px;color:#555;">Please find your quotation <strong>${form.quote_number}</strong> for <strong>${form.event_name}</strong>.</p>
    ${form.total_amount ? `<p style="font-size:16px;font-weight:700;color:#be185d;">Total: ₹${Math.round(totalAmount).toLocaleString("en-IN")}</p>` : ""}
  </div>
  <div style="padding:24px 40px;border:1px solid #fce7f3;border-top:none;text-align:center;">
    <a href="${quoteUrl}" style="display:inline-block;background:#be185d;color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;">View & Accept Quotation →</a>
  </div>
  <div style="padding:16px 40px;background:#fff1f2;border:1px solid #fce7f3;border-radius:0 0 12px 12px;text-align:center;">
    <p style="font-size:11px;color:#9ca3af;">${companyName} · ${brand?.email || ""} · ${brand?.phone || ""}</p>
  </div>
</div>`;
    await base44.integrations.Core.SendEmail({ to: form.sent_to_email, subject: `Quotation ${form.quote_number} – ${form.event_name}`, body: emailBody });
    alert(`Email sent to ${form.sent_to_email}`);
  };

  const sendWhatsApp = () => {
    if (!quoteUrl) return;
    const msg = encodeURIComponent(`Hi ${form.client_name},\n\nYour quotation *${form.quote_number}* for *${form.event_name}* is ready.\n\nTotal: ₹${Math.round(totalAmount).toLocaleString("en-IN")}\n\nView & Accept: ${quoteUrl}`);
    window.open(`https://wa.me/?text=${msg}`, "_blank");
  };

  const copyLink = () => {
    if (!quoteUrl) return;
    navigator.clipboard.writeText(quoteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const downloadPDF = () => {
    if (!quoteId) return;
    window.open(`/quote/${quoteId}`, "_blank");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl w-[calc(100vw-16px)] max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{quote ? "Edit Quotation" : "New Quotation"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-5">
            {/* Mode toggle + Template/Suggest buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 p-1 bg-secondary rounded-lg">
                <button onClick={() => setMode("manual")} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === "manual" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}>✏️ Manual Entry</button>
                <button onClick={() => setMode("paste")} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === "paste" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}>📋 Table Paste</button>
              </div>
              <Button type="button" size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => setShowTemplates(true)}>
                <BookTemplate className="h-3.5 w-3.5" /> Templates
              </Button>
              {mode === "manual" && (
                <Button type="button" size="sm" variant="outline" className="gap-1.5 text-xs" onClick={loadSuggestions}>
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Auto Suggest
                </Button>
              )}
            </div>

            {/* Suggestions panel */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-amber-800">Suggested items from past quotations — click to add</p>
                  <button className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setShowSuggestions(false)}>✕</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {suggestions.slice(0, 20).map((item, i) => (
                    <button key={i} onClick={() => addSuggestion(item)}
                      className="px-2.5 py-1 rounded-full bg-white border border-amber-200 text-xs hover:bg-amber-100 transition-colors">
                      {item.particulars} {item.rate ? `· ₹${Number(item.rate).toLocaleString("en-IN")}` : ""}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Header fields */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <Label>Quote Number</Label>
                <Input value={form.quote_number} onChange={e => setForm(f => ({ ...f, quote_number: e.target.value }))} placeholder="QTN-0001" />
              </div>
              <div>
                <Label>Valid Until</Label>
                <Input type="date" value={form.valid_until} onChange={e => setForm(f => ({ ...f, valid_until: e.target.value }))} />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Draft","Sent","Accepted","Rejected","Revised"].map(s=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            {/* Client + Event */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label>Client Name *</Label>
                <Input value={form.client_name} onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))} required placeholder="Client name" />
              </div>
              {!preselectedEvent ? (
                <div className="relative">
                  <Label>Linked Event <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <Input
                    value={eventSearch}
                    onChange={e => { setEventSearch(e.target.value); setShowEventDrop(true); if (!e.target.value) setForm(f => ({ ...f, event_id: "", event_name: "" })); }}
                    onFocus={() => setShowEventDrop(true)}
                    placeholder="Type to search events..."
                  />
                  {showEventDrop && eventSearch && filteredEvents.length > 0 && (
                    <div className="absolute z-50 w-full mt-1 rounded-lg border border-border bg-popover shadow-lg max-h-40 overflow-y-auto">
                      {filteredEvents.slice(0, 8).map(e => (
                        <button key={e.id} type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-secondary flex items-center justify-between"
                          onClick={() => handleEventSelect(e)}>
                          <span>{e.event_name}</span>
                          <span className="text-xs text-muted-foreground">{e.client_name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <Label>Event</Label>
                  <div className="h-9 flex items-center px-3 rounded-md border border-border bg-secondary/30 text-sm font-medium">{preselectedEvent.event_name}</div>
                </div>
              )}
            </div>

            {/* Corporate / Customer Data */}
            <div className="rounded-lg border border-border p-3 space-y-3 bg-secondary/20">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Customer / Billing Details</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <Label>Company Name</Label>
                  <Input value={form.company_name} onChange={e => setForm(f => ({ ...f, company_name: e.target.value }))} placeholder="Company / Family name" />
                </div>
                <div>
                  <Label>GST Number</Label>
                  <Input value={form.gst_number} onChange={e => setForm(f => ({ ...f, gst_number: e.target.value }))} placeholder="GST registration number" />
                </div>
                <div className="col-span-2">
                  <Label>Billing Address</Label>
                  <Input value={form.billing_address} onChange={e => setForm(f => ({ ...f, billing_address: e.target.value }))} placeholder="Full billing address" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Send to Email</Label>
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

            {/* MANUAL MODE */}
            {mode === "manual" && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Line Items</Label>
                  <Button size="sm" variant="outline" onClick={addItem} className="gap-1 text-xs"><Plus className="h-3 w-3" /> Add Row</Button>
                </div>
                {/* Mobile: card layout */}
                <div className="block md:hidden space-y-3">
                  {items.map((item, idx) => (
                    <div key={idx} className="rounded-lg border border-border p-3 space-y-2 bg-secondary/10">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground">Item {idx + 1}</span>
                        <button onClick={() => removeItem(idx)} className="text-destructive p-1"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                      <Input value={item.particulars} onChange={e => updateItem(idx, "particulars", e.target.value)} className="h-8 text-xs" placeholder="Item name" />
                      <Input value={item.details} onChange={e => updateItem(idx, "details", e.target.value)} className="h-8 text-xs" placeholder="Description" />
                      <div className="grid grid-cols-2 gap-2">
                        <div><label className="text-xs text-muted-foreground">Qty</label><Input type="number" value={item.quantity} onChange={e => updateItem(idx, "quantity", e.target.value)} className="h-8 text-xs" /></div>
                        <div><label className="text-xs text-muted-foreground">Rate (₹)</label><Input type="number" value={item.rate} onChange={e => updateItem(idx, "rate", e.target.value)} className="h-8 text-xs" /></div>
                        <div><label className="text-xs text-muted-foreground">Disc %</label><Input type="number" value={item.discount} onChange={e => updateItem(idx, "discount", e.target.value)} className="h-8 text-xs" /></div>
                        <div><label className="text-xs text-muted-foreground">GST %</label><Input type="number" value={item.gst} onChange={e => updateItem(idx, "gst", e.target.value)} className="h-8 text-xs" /></div>
                      </div>
                      <div className="text-sm font-semibold text-primary">Total: ₹{(item.line_total || 0).toLocaleString("en-IN")}</div>
                    </div>
                  ))}
                </div>
                {/* Desktop: table layout */}
                <div className="hidden md:block overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-secondary/50 border-b border-border">
                        {["Particulars", "Details", "Qty", "Rate (₹)", "Disc %", "GST %", "Total", ""].map(h => (
                          <th key={h} className="text-left py-2 px-2 font-semibold text-muted-foreground">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => (
                        <tr key={idx} className="border-b border-border/50">
                          <td className="px-1 py-1"><Input value={item.particulars} onChange={e => updateItem(idx, "particulars", e.target.value)} className="h-8 text-xs min-w-[120px]" placeholder="Item name" /></td>
                          <td className="px-1 py-1"><Input value={item.details} onChange={e => updateItem(idx, "details", e.target.value)} className="h-8 text-xs min-w-[120px]" placeholder="Description" /></td>
                          <td className="px-1 py-1"><Input type="number" value={item.quantity} onChange={e => updateItem(idx, "quantity", e.target.value)} className="h-8 text-xs w-14" /></td>
                          <td className="px-1 py-1"><Input type="number" value={item.rate} onChange={e => updateItem(idx, "rate", e.target.value)} className="h-8 text-xs w-24" /></td>
                          <td className="px-1 py-1"><Input type="number" value={item.discount} onChange={e => updateItem(idx, "discount", e.target.value)} className="h-8 text-xs w-14" /></td>
                          <td className="px-1 py-1"><Input type="number" value={item.gst} onChange={e => updateItem(idx, "gst", e.target.value)} className="h-8 text-xs w-14" /></td>
                          <td className="px-2 py-1 font-semibold text-primary whitespace-nowrap">₹{(item.line_total || 0).toLocaleString("en-IN")}</td>
                          <td className="px-1 py-1"><button onClick={() => removeItem(idx)} className="text-destructive hover:text-destructive/80 p-1"><Trash2 className="h-3.5 w-3.5" /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PASTE MODE */}
            {mode === "paste" && (
              <div>
                <Label>Paste from Excel / Google Sheets</Label>
                <div className="mt-1 relative">
                  <textarea
                    className="w-full h-28 rounded-lg border border-border bg-secondary/30 px-3 py-2 text-sm font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                    placeholder="Click here and paste your Excel data (Ctrl+V)."
                    value={pastedRaw}
                    onChange={e => { setPastedRaw(e.target.value); setForm(f => ({ ...f, table_data: e.target.value })); }}
                    onPaste={handlePaste}
                  />
                  {pastedRaw && <button onClick={() => { setPastedRaw(""); setForm(f => ({ ...f, table_data: "" })); }} className="absolute top-2 right-2 text-xs text-muted-foreground hover:text-destructive">Clear</button>}
                </div>
                {pastedRaw && (
                  <div className="mt-2 overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-xs">
                      <tbody>
                        {parsePastedTable(pastedRaw).map((row, ri) => (
                          <tr key={ri} className={ri === 0 ? "bg-primary/10 font-semibold" : ri % 2 === 0 ? "bg-background" : "bg-secondary/30"}>
                            {row.map((cell, ci) => <td key={ci} className="py-1.5 px-2 border-b border-border/50">{cell}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-3 mt-3">
                  <div><Label>Subtotal (₹)</Label><Input type="number" value={form.subtotal} onChange={e => setForm(f => ({ ...f, subtotal: e.target.value }))} placeholder="0" /></div>
                  <div><Label>GST Rate (%)</Label><Input type="number" value={form.gst_rate} onChange={e => setForm(f => ({ ...f, gst_rate: Number(e.target.value) }))} /></div>
                  <div>
                    <Label>Total (auto)</Label>
                    <div className="h-9 flex items-center px-3 rounded-md border border-border bg-background text-sm font-semibold text-primary">
                      {subtotal > 0 ? `₹${Math.round(totalAmount).toLocaleString("en-IN")}` : "—"}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Totals (manual) */}
            {mode === "manual" && items.length > 0 && (
              <div className="flex justify-end">
                <div className="w-64 space-y-1.5 bg-secondary/30 rounded-lg p-3">
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>₹{Math.round(subtotal).toLocaleString("en-IN")}</span></div>
                  {totalDiscount > 0 && <div className="flex justify-between text-sm text-green-600"><span>Discount</span><span>- ₹{Math.round(totalDiscount).toLocaleString("en-IN")}</span></div>}
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">GST</span><span>₹{Math.round(gstAmount).toLocaleString("en-IN")}</span></div>
                  <div className="flex justify-between text-base font-bold border-t border-border pt-2 mt-1">
                    <span>Total</span><span className="text-primary">₹{Math.round(totalAmount).toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <Label>Additional Notes</Label>
              <VoiceInput value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} placeholder="Inclusions, exclusions, special remarks..." />
            </div>
            <div>
              <Label>Terms & Conditions</Label>
              <Textarea value={form.terms_conditions} onChange={e => setForm(f => ({ ...f, terms_conditions: e.target.value }))} rows={4} />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="button" variant="outline" disabled={saving} onClick={() => handleSave("Draft").then(() => onOpenChange(false))}>
                {saving ? "Saving..." : "Save Draft"}
              </Button>
              <Button type="button" disabled={saving} onClick={handleSendQuotation} className="gap-1.5 bg-primary">
                <Send className="h-4 w-4" /> {saving ? "Saving..." : "Send Quotation"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Templates Dialog */}
      <QuotationTemplateDialog open={showTemplates} onOpenChange={setShowTemplates} onSelectTemplate={applyTemplate} />

      {/* Send Options Dialog */}
      <Dialog open={showSendDialog} onOpenChange={(v) => { setShowSendDialog(v); if (!v) onOpenChange(false); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Send Quotation</DialogTitle>
            <p className="text-sm text-muted-foreground">{form.quote_number} · {form.client_name}</p>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <button
              onClick={sendEmail}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-blue-50 hover:border-blue-200 transition-colors group"
            >
              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center group-hover:bg-blue-200">
                <Mail className="h-5 w-5 text-blue-600" />
              </div>
              <span className="text-sm font-medium">Email</span>
              {form.sent_to_email && <span className="text-xs text-muted-foreground truncate w-full text-center">{form.sent_to_email}</span>}
            </button>

            <button
              onClick={sendWhatsApp}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-green-50 hover:border-green-200 transition-colors group"
            >
              <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center group-hover:bg-green-200">
                <MessageCircle className="h-5 w-5 text-green-600" />
              </div>
              <span className="text-sm font-medium">WhatsApp</span>
            </button>

            <button
              onClick={copyLink}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-purple-50 hover:border-purple-200 transition-colors group"
            >
              <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center group-hover:bg-purple-200">
                <Link2 className="h-5 w-5 text-purple-600" />
              </div>
              <span className="text-sm font-medium">{copiedLink ? "Copied!" : "Copy Link"}</span>
            </button>

            <button
              onClick={downloadPDF}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-rose-50 hover:border-rose-200 transition-colors group"
            >
              <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center group-hover:bg-rose-200">
                <Download className="h-5 w-5 text-rose-600" />
              </div>
              <span className="text-sm font-medium">Download PDF</span>
            </button>
          </div>
          {quoteUrl && (
            <p className="text-xs text-muted-foreground mt-2 break-all bg-secondary/40 rounded p-2">{quoteUrl}</p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}