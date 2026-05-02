import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, BookTemplate, Pencil, Copy } from "lucide-react";

const EMPTY_ITEM = { particulars: "", details: "", quantity: 1, rate: 0, discount: 0, gst: 18, line_total: 0 };
const CATEGORIES = ["Decor", "Photography", "Catering", "Full Package", "Venue", "Custom"];

function calcLineTotal(item) {
  const base = Number(item.quantity || 0) * Number(item.rate || 0);
  const afterDiscount = base * (1 - (Number(item.discount || 0) / 100));
  return Math.round(afterDiscount);
}

export default function QuotationTemplateDialog({ open, onOpenChange, onSelectTemplate }) {
  const [templates, setTemplates] = useState([]);
  const [editing, setEditing] = useState(null); // null = list, {} = new/edit form
  const [form, setForm] = useState({ template_name: "", description: "", category: "Custom", gst_rate: 18, notes: "", terms_conditions: "" });
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) loadTemplates();
  }, [open]);

  const loadTemplates = async () => {
    const data = await base44.entities.QuotationTemplate.list("-created_date");
    setTemplates(data);
  };

  const startNew = () => {
    setForm({ template_name: "", description: "", category: "Custom", gst_rate: 18, notes: "", terms_conditions: "" });
    setItems([{ ...EMPTY_ITEM }]);
    setEditing("new");
  };

  const startEdit = (t) => {
    setForm({ template_name: t.template_name, description: t.description || "", category: t.category || "Custom", gst_rate: t.gst_rate || 18, notes: t.notes || "", terms_conditions: t.terms_conditions || "" });
    try { setItems(t.items_json ? JSON.parse(t.items_json) : [{ ...EMPTY_ITEM }]); } catch { setItems([{ ...EMPTY_ITEM }]); }
    setEditing(t);
  };

  const updateItem = (idx, field, value) => {
    setItems(prev => prev.map((item, i) => {
      if (i !== idx) return item;
      const updated = { ...item, [field]: value };
      updated.line_total = calcLineTotal(updated);
      return updated;
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    const data = { ...form, items_json: JSON.stringify(items) };
    if (editing === "new") {
      await base44.entities.QuotationTemplate.create(data);
    } else {
      await base44.entities.QuotationTemplate.update(editing.id, data);
    }
    setSaving(false);
    setEditing(null);
    loadTemplates();
  };

  const handleDelete = async (id) => {
    await base44.entities.QuotationTemplate.delete(id);
    loadTemplates();
  };

  const handleSelect = (t) => {
    onSelectTemplate(t);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <BookTemplate className="h-5 w-5" /> Quotation Templates
          </DialogTitle>
        </DialogHeader>

        {editing ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Template Name *</Label>
                <Input value={form.template_name} onChange={e => setForm(f => ({ ...f, template_name: e.target.value }))} placeholder="e.g. Standard Decor Package" />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Default GST Rate (%)</Label>
                <Input type="number" value={form.gst_rate} onChange={e => setForm(f => ({ ...f, gst_rate: Number(e.target.value) }))} />
              </div>
              <div className="col-span-2">
                <Label>Description</Label>
                <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description of this template" />
              </div>
            </div>

            {/* Line Items */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Line Items</Label>
                <Button size="sm" variant="outline" onClick={() => setItems(p => [...p, { ...EMPTY_ITEM }])} className="gap-1 text-xs">
                  <Plus className="h-3 w-3" /> Add Row
                </Button>
              </div>
              <div className="space-y-2">
                {items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                    <Input className="col-span-4 h-8 text-xs" value={item.particulars} onChange={e => updateItem(idx, "particulars", e.target.value)} placeholder="Item name" />
                    <Input className="col-span-3 h-8 text-xs" value={item.details} onChange={e => updateItem(idx, "details", e.target.value)} placeholder="Details" />
                    <Input type="number" className="col-span-1 h-8 text-xs" value={item.quantity} onChange={e => updateItem(idx, "quantity", e.target.value)} placeholder="Qty" />
                    <Input type="number" className="col-span-2 h-8 text-xs" value={item.rate} onChange={e => updateItem(idx, "rate", e.target.value)} placeholder="Rate" />
                    <div className="col-span-1 text-xs font-semibold text-primary text-right">₹{(item.line_total || 0).toLocaleString("en-IN")}</div>
                    <button className="col-span-1 text-destructive flex justify-center" onClick={() => setItems(p => p.filter((_, i) => i !== idx))}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label>Default Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} placeholder="Inclusions, notes..." />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving || !form.template_name}>
                {saving ? "Saving..." : "Save Template"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={startNew} className="gap-1.5"><Plus className="h-4 w-4" /> New Template</Button>
            </div>
            {templates.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <BookTemplate className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">No templates yet. Create one for quick reuse.</p>
              </div>
            ) : (
              templates.map(t => (
                <div key={t.id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3 hover:bg-secondary/20">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{t.template_name}</p>
                    <p className="text-xs text-muted-foreground">{t.category}{t.description ? ` · ${t.description}` : ""}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {t.items_json ? (() => { try { return `${JSON.parse(t.items_json).length} items`; } catch { return ""; } })() : ""}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <Button size="sm" variant="outline" className="gap-1 text-xs h-8" onClick={() => handleSelect(t)}>
                      <Copy className="h-3.5 w-3.5" /> Use
                    </Button>
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => startEdit(t)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive" onClick={() => handleDelete(t.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}