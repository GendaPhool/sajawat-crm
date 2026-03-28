import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "../StatusBadge";
import CurrencyDisplay from "../CurrencyDisplay";

const expenseCategories = ["Decor", "Venue", "Catering", "Photography", "Travel", "Artists", "Logistics", "Miscellaneous"];

export default function EventExpenses({ eventId }) {
  const [expenses, setExpenses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ expense_category: "Decor", vendor_name: "", amount: "", payment_status: "Pending", payment_method: "Bank Transfer", expense_date: "", notes: "" });

  const load = async () => {
    const data = await base44.entities.Expense.filter({ event_id: eventId });
    setExpenses(data);
  };

  useEffect(() => { load(); }, [eventId]);

  const handleSave = async (e) => {
    e.preventDefault();
    await base44.entities.Expense.create({ ...form, event_id: eventId, amount: Number(form.amount) });
    setShowForm(false);
    setForm({ expense_category: "Decor", vendor_name: "", amount: "", payment_status: "Pending", payment_method: "Bank Transfer", expense_date: "", notes: "" });
    load();
  };

  const handleDelete = async (id) => {
    await base44.entities.Expense.delete(id);
    load();
  };

  const total = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const paid = expenses.filter(e => e.payment_status === "Paid").reduce((s, e) => s + (e.amount || 0), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold">Expenses ({expenses.length})</h3>
          <p className="text-xs text-muted-foreground">Total: <CurrencyDisplay amount={total} /> • Paid: <CurrencyDisplay amount={paid} /></p>
        </div>
        <Button size="sm" onClick={() => setShowForm(true)} className="gap-1">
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
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Amount</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map(exp => (
                <tr key={exp.id} className="border-b last:border-0 hover:bg-secondary/20">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-muted-foreground" />
                      {exp.expense_category}
                    </div>
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{exp.vendor_name || "-"}</td>
                  <td className="py-3 px-4 text-right font-semibold"><CurrencyDisplay amount={exp.amount} /></td>
                  <td className="py-3 px-4"><StatusBadge status={exp.payment_status} /></td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(exp.id)}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <Label>Category</Label>
              <Select value={form.expense_category} onValueChange={v => setForm(f => ({ ...f, expense_category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {expenseCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Vendor Name</Label><Input value={form.vendor_name} onChange={e => setForm(f => ({ ...f, vendor_name: e.target.value }))} /></div>
            <div><Label>Amount (₹) *</Label><Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required /></div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Payment Status</Label>
                <Select value={form.payment_status} onValueChange={v => setForm(f => ({ ...f, payment_status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Pending", "Partially Paid", "Paid"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Method</Label>
                <Select value={form.payment_method} onValueChange={v => setForm(f => ({ ...f, payment_method: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Cash", "Bank Transfer", "UPI", "Cheque", "Credit Card"].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Expense Date</Label><Input type="date" value={form.expense_date} onChange={e => setForm(f => ({ ...f, expense_date: e.target.value }))} /></div>
            <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit">Add Expense</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}