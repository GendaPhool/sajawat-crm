import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";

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

export default function QuotationForm({ open, onOpenChange, quote, events, leads, users, brand, onSave, allQuotes = [] }) {
  const [mode, setMode] = useState("manual"); // "manual" | "paste"
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [pastedRaw, setPastedRaw] = useState("");
  const [eventSearch, setEventSearch] = useState("");
  const [showEventDrop, setShowEventDrop] = useState(false);
  const [form, setForm] = useState({
    quote_number: "", valid_until: "", client_name: "", event_id: "", event_name: "", lead_id: "",
    gst_rate: 18, notes: "", terms_conditions: DEFAULT_TC, sent_to_email: "", prepared_by: "",
    status: "Draft", table_data: "",
  });

  useEffect(() => {
    if (!open) return;
    if (quote) {
      setForm({
        quote_number: quote.quote_number || "",
        valid_until: quote.valid_until || "",
        client_name: quote.client_name || "",
        event_id: quote.event_id || "",
        event_name: quote.event_name || "",
        lead_id: quote.lead_id || "",
        gst_rate: quote.gst_rate ?? 18,
        notes: quote.notes || "",
        terms_conditions: quote.terms_conditions || DEFAULT_TC,
        sent_to_email: quote.sent_to_email || "",
        prepared_by: quote.prepared_by || "",
        status: quote.status || "Draft",
        table_data: quote.table_data || "",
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
      setForm({ quote_number: "", valid_until: "", client_name: "", event_id: "", event_name: "", lead_id: "", gst_rate: 18, notes: "", terms_conditions: DEFAULT_TC, sent_to_email: "", prepared_by: "", status: "Draft", table_data: "" });
      setItems([{ ...EMPTY_ITEM }]);
      setPastedRaw("");
      setEventSearch("");
      setMode("manual");
    }
  }, [open, quote]);

  const updateItem = (idx, field, value) => {
    setItems(prev => {
      const next = prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = { ...item, [field]: value };
        updated.line_total = calcLineTotal(updated);
        return updated;
      });
      return next;
    });
  };

  const addItem = () => setItems(prev => [...prev, { ...EMPTY_ITEM }]);
  const removeItem = (idx) => setItems(prev => prev.filter((_, i) => i !== idx));

  const subtotal = items.reduce((sum, item) => {
    const base = Number(item.quantity || 0) * Number(item.rate || 0);
    const afterDiscount = base * (1 - (Number(item.discount || 0) / 100));
    return sum + afterDiscount;
  }, 0);

  const totalDiscount = items.reduce((sum, item) => {
    const base = Number(item.quantity || 0) * Number(item.rate || 0);
    return sum + (base * (Number(item.discount || 0) / 100));
  }, 0);

  const gstAmount = items.reduce((sum, item) => {
    const base = Number(item.quantity || 0) * Number(item.rate || 0);
    const afterDiscount = base * (1 - (Number(item.discount || 0) / 100));
    return sum + (afterDiscount * (Number(item.gst || 0) / 100));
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
  const filteredLeads = leads.filter(l => l.client_name?.toLowerCase().includes(form.client_name?.toLowerCase() || ""));

  const handleSave = async (andSend = false) => {
    setSaving(true);
    const nextVersion = quote ? (quote.version || 1) : (allQuotes.filter(q => q.event_id === form.event_id).reduce((m, q) => Math.max(m, q.version || 1), 0) + 1);
    const data = {
      ...form,
      version: nextVersion,
      items_json: JSON.stringify(items),
      subtotal: Math.round(subtotal),
      gst_amount: Math.round(gstAmount),
      total_amount: Math.round(totalAmount),
      status: andSend ? "Sent" : (form.status || "Draft"),
      sent_date: andSend ? new Date().toISOString() : (quote?.sent_date),
    };

    if (andSend && form.sent_to_email) {
      setSending(true);
      const savedQuote = await onSave(data);
    }

    await onSave(data);
    setSaving(false);
    setSending(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">{quote ? "Edit Quotation" : "New Quotation"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Mode toggle */}
          <div className="flex items-center gap-2 p-1 bg-secondary rounded-lg w-fit">
            <button onClick={() => setMode("manual")} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === "manual" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}>Manual Entry</button>
            <button onClick={() => setMode("paste")} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === "paste" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}>Table Paste</button>
          </div>

          {/* Header fields */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div>
              <Label>Quote Number</Label>
              <Input value={form.quote_number} onChange={e => setForm(f => ({ ...f, quote_number: e.target.value }))} placeholder="QT-001" />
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
              <div className="overflow-x-auto rounded-lg border border-border">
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
                        <td className="px-2 py-1 font-semibold text-primary whitespace-nowrap">₹{item.line_total?.toLocaleString("en-IN")}</td>
                        <td className="px-1 py-1">
                          <button onClick={() => removeItem(idx)} className="text-destructive hover:text-destructive/80 p-1">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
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
                  placeholder="Click here and paste your Excel data (Ctrl+V). Tab-separated values are auto-detected."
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
              {/* Still show subtotal fields for paste mode */}
              <div className="grid grid-cols-3 gap-3 mt-3">
                <div><Label>Subtotal (₹)</Label><Input type="number" value={form.subtotal || ""} onChange={e => setForm(f => ({ ...f, subtotal: e.target.value }))} placeholder="0" /></div>
                <div><Label>GST Rate (%)</Label><Input type="number" value={form.gst_rate} onChange={e => setForm(f => ({ ...f, gst_rate: Number(e.target.value) }))} /></div>
                <div>
                  <Label>Total</Label>
                  <div className="h-9 flex items-center px-3 rounded-md border border-border bg-background text-sm font-semibold text-primary">
                    {form.subtotal ? `₹${Math.round(Number(form.subtotal) * (1 + form.gst_rate / 100)).toLocaleString("en-IN")}` : "—"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Totals (manual mode) */}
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

          <div><Label>Additional Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} placeholder="Inclusions, exclusions, special remarks..." /></div>
          <div><Label>Terms & Conditions</Label><Textarea value={form.terms_conditions} onChange={e => setForm(f => ({ ...f, terms_conditions: e.target.value }))} rows={4} /></div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="button" variant="outline" disabled={saving} onClick={() => handleSave(false)}>{saving ? "Saving..." : "Save Draft"}</Button>
            <Button type="button" disabled={saving} onClick={() => handleSave(false)} className="gap-1.5">
              Save Quotation
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}