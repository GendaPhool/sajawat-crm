import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Receipt, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "../StatusBadge";
import CurrencyDisplay from "../CurrencyDisplay";

const CATEGORIES = ["Decor", "Venue", "Catering", "Photography", "Travel", "Artists", "Logistics", "Tenthouse", "Labour", "Flowers", "Props", "Services", "Food", "Miscellaneous"];
const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank Transfer", "Direct from Client"];

export default function EventExpenses({ eventId }) {
  const [expenses, setExpenses] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingExp, setEditingExp] = useState(null);
  const [vendorSearch, setVendorSearch] = useState("");
  const [showVendorDrop, setShowVendorDrop] = useState(false);
  const [form, setForm] = useState({ expense_category: "Decor", vendor_name: "", vendor_id: "", amount: "", payment_status: "Pending", payment_method: "Cash", expense_date: "", expense_made_by: "", notes: "" });

  const load = async () => {
    const [data, vs, us] = await Promise.all([
      base44.entities.Expense.filter({ event_id: eventId }),
      base44.entities.Vendor.list("-created_date", 200),
      base44.entities.User.list().catch(() => []),
    ]);
    setExpenses(data);
    setVendors(vs);
    setUsers(us);
  };

  useEffect(() => { load(); }, [eventId]);

  const openEdit = (exp) => {
    setEditingExp(exp);
    setForm({ ...exp, amount: exp.amount || "" });
    setVendorSearch(exp.vendor_name || "");
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const data = { ...form, event_id: eventId, amount: Number(form.amount) };
    if (editingExp) {
      await base44.entities.Expense.update(editingExp.id, data);
    } else {
      await base44.entities.Expense.create(data);
    }
    setShowForm(false);
    setEditingExp(null);
    setForm({ expense_category: "Decor", vendor_name: "", vendor_id: "", amount: "", payment_status: "Pending", payment_method: "Cash", expense_date: "", expense_made_by: "", notes: "" });
    setVendorSearch("");
    load();
  };

  const handleDelete = async (id) => {
    await base44.entities.Expense.delete(id);
    load();
  };

  const total = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const paid = expenses.filter(e => e.payment_status === "Paid").reduce((s, e) => s + (e.amount || 0), 0);
  const filteredVendors = vendors.filter(v => v.vendor_name.toLowerCase().includes(vendorSearch.toLowerCase()));

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold">Expenses ({expenses.length})</h3>
          <p className="text-xs text-muted-foreground">Total: <CurrencyDisplay amount={total} /> · Paid: <CurrencyDisplay amount={paid} /></p>
        </div>
        <Button size="sm" onClick={() => { setEditingExp(null); setVendorSearch(""); setForm({ expense_category: "Decor", vendor_name: "", vendor_id: "", amount: "", payment_status: "Pending", payment_method: "Cash", expense_date: "", expense_made_by: "", notes: "" }); setShowForm(true); }} className="gap-1">
          <Plus className="h-3.5 w-3.5" /> Add Expense
        </Button>
      </div>

      {expenses.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">No expenses logged yet</p>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-secondary/30">
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Category</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Vendor</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">By</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Amount</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map(exp => (
                <tr key={exp.id} className="border-b last:border-0 hover:bg-secondary/20 cursor-pointer" onClick={() => openEdit(exp)}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2"><Receipt className="h-4 w-4 text-muted-foreground" />{exp.expense_category}</div>
                    {exp.payment_method && <p className="text-xs text-muted-foreground mt-0.5">{exp.payment_method}</p>}
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{exp.vendor_name || "-"}</td>
                  <td className="py-3 px-4 hidden lg:table-cell text-muted-foreground">{exp.expense_made_by || "-"}</td>
                  <td className="py-3 px-4 text-right font-semibold"><CurrencyDisplay amount={exp.amount} /></td>
                  <td className="py-3 px-4"><StatusBadge status={exp.payment_status} /></td>
                  <td className="py-3 px-4 text-right" onClick={e => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(exp)}><Edit2 className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="sm" className="text-destructive text-xs" onClick={() => handleDelete(exp.id)}>×</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingExp ? "Edit Expense" : "Add Expense"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <Label>Category</Label>
              <Select value={form.expense_category} onValueChange={v => setForm(f => ({ ...f, expense_category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {/* Vendor with suggestions */}
            <div className="relative">
              <Label>Vendor</Label>
              <Input
                value={vendorSearch}
                onChange={e => { setVendorSearch(e.target.value); setForm(f => ({ ...f, vendor_name: e.target.value, vendor_id: "" })); setShowVendorDrop(true); }}
                onFocus={() => setShowVendorDrop(true)}
                placeholder="Type vendor name..."
              />
              {showVendorDrop && vendorSearch && filteredVendors.length > 0 && (
                <div className="absolute z-50 w-full mt-1 rounded-lg border border-border bg-popover shadow-lg max-h-32 overflow-y-auto">
                  {filteredVendors.slice(0, 6).map(v => (
                    <button key={v.id} type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-secondary"
                      onClick={() => { setVendorSearch(v.vendor_name); setForm(f => ({ ...f, vendor_name: v.vendor_name, vendor_id: v.id })); setShowVendorDrop(false); }}>
                      {v.vendor_name} <span className="text-xs text-muted-foreground">— {v.category}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div><Label>Amount (₹) *</Label><Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required /></div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Payment Status</Label>
                <Select value={form.payment_status} onValueChange={v => setForm(f => ({ ...f, payment_status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Pending", "Partially Paid", "Paid"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Method</Label>
                <Select value={form.payment_method} onValueChange={v => setForm(f => ({ ...f, payment_method: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Expense Made By</Label>
              {users.length > 0 ? (
                <Select value={form.expense_made_by} onValueChange={v => setForm(f => ({ ...f, expense_made_by: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select team member" /></SelectTrigger>
                  <SelectContent>{users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}</SelectContent>
                </Select>
              ) : (
                <Input value={form.expense_made_by} onChange={e => setForm(f => ({ ...f, expense_made_by: e.target.value }))} />
              )}
            </div>
            <div><Label>Expense Date</Label><Input type="date" value={form.expense_date} onChange={e => setForm(f => ({ ...f, expense_date: e.target.value }))} /></div>
            <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">{editingExp ? "Update" : "Add Expense"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}