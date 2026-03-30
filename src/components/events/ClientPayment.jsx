import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "../StatusBadge";
import CurrencyDisplay from "../CurrencyDisplay";
import { format } from "date-fns";

const PAYMENT_METHODS = ["Cash", "UPI", "Bank Transfer", "Settled with Vendor"];
const PAYMENT_STATUSES = ["Deposit Pending", "Part Payment Pending", "Final Payment Pending", "Fully Paid"];

export default function ClientPayment({ event, onEventUpdate }) {
  const [payments, setPayments] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [splits, setSplits] = useState([{ method: "Cash", amount: "" }]);
  const [form, setForm] = useState({ payment_date: new Date().toISOString().slice(0, 10), notes: "", recorded_by: "", payment_status_update: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [data, userData] = await Promise.all([
      base44.entities.ClientPayment.filter({ event_id: event.id }),
      base44.entities.User.list().catch(() => []),
    ]);
    setPayments(data);
    setUsers(userData);
  };

  useEffect(() => { load(); }, [event.id]);

  const totalReceived = payments.reduce((s, p) => s + (p.amount || 0), 0);
  const pendingAmount = (event.total_event_value || 0) - totalReceived;

  const addSplit = () => setSplits(s => [...s, { method: "Cash", amount: "" }]);
  const removeSplit = (i) => setSplits(s => s.filter((_, idx) => idx !== i));
  const updateSplit = (i, key, val) => setSplits(s => s.map((sp, idx) => idx === i ? { ...sp, [key]: val } : sp));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const totalSplit = splits.reduce((s, sp) => s + (Number(sp.amount) || 0), 0);
    // Create one payment per split
    await Promise.all(splits.map(sp =>
      base44.entities.ClientPayment.create({
        event_id: event.id,
        amount: Number(sp.amount) || 0,
        payment_method: sp.method,
        payment_date: form.payment_date,
        notes: form.notes,
        recorded_by: form.recorded_by,
      })
    ));
    // Update event's amount_received
    const newTotal = totalReceived + totalSplit;
    const updateData = { amount_received: newTotal };
    if (form.payment_status_update) updateData.payment_status = form.payment_status_update;
    await base44.entities.Event.update(event.id, updateData);
    onEventUpdate?.();
    setShowForm(false);
    setSplits([{ method: "Cash", amount: "" }]);
    setForm({ payment_date: new Date().toISOString().slice(0, 10), notes: "", recorded_by: "", payment_status_update: "" });
    setSaving(false);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold">Client Payments</h3>
          <p className="text-xs text-muted-foreground">
            Received: <span className="font-semibold text-green-600"><CurrencyDisplay amount={totalReceived} /></span>
            {" · "}Pending: <span className="font-semibold text-red-500"><CurrencyDisplay amount={pendingAmount > 0 ? pendingAmount : 0} /></span>
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm(true)} className="gap-1">
          <Plus className="h-3.5 w-3.5" /> Record Payment
        </Button>
      </div>

      {/* Payment status */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-sm text-muted-foreground">Status:</span>
        <StatusBadge status={event.payment_status || "Deposit Pending"} />
        <span className="text-sm text-muted-foreground ml-2">
          <CurrencyDisplay amount={totalReceived} /> / <CurrencyDisplay amount={event.total_event_value} />
        </span>
      </div>

      {payments.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">No payments recorded yet</p>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-secondary/30">
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Method</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Amount</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">By</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Notes</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.id} className="border-b last:border-0 hover:bg-secondary/20">
                  <td className="py-3 px-4">{p.payment_date}</td>
                  <td className="py-3 px-4">{p.payment_method}</td>
                  <td className="py-3 px-4 text-right font-semibold text-green-600"><CurrencyDisplay amount={p.amount} /></td>
                  <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{p.recorded_by || "-"}</td>
                  <td className="py-3 px-4 hidden lg:table-cell text-muted-foreground">{p.notes || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><IndianRupee className="h-4 w-4" /> Record Client Payment</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div><Label>Payment Date *</Label><Input type="date" value={form.payment_date} onChange={e => setForm(f => ({ ...f, payment_date: e.target.value }))} required /></div>

            {/* Split payments */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Payment Splits</Label>
                <Button type="button" size="sm" variant="outline" onClick={addSplit}>+ Add Split</Button>
              </div>
              <div className="space-y-2">
                {splits.map((sp, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <Select value={sp.method} onValueChange={v => updateSplit(i, "method", v)}>
                      <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                    </Select>
                    <Input type="number" placeholder="₹ Amount" value={sp.amount} onChange={e => updateSplit(i, "amount", e.target.value)} className="w-32" />
                    {splits.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => removeSplit(i)} className="text-destructive px-1">×</Button>}
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Total: <CurrencyDisplay amount={splits.reduce((s, sp) => s + (Number(sp.amount) || 0), 0)} />
              </p>
            </div>

            <div>
              <Label>Update Payment Status</Label>
              <Select value={form.payment_status_update} onValueChange={v => setForm(f => ({ ...f, payment_status_update: v }))}>
                <SelectTrigger><SelectValue placeholder="Keep current..." /></SelectTrigger>
                <SelectContent>{PAYMENT_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            <div>
              <Label>Recorded By</Label>
              {users.length > 0 ? (
                <Select value={form.recorded_by} onValueChange={v => setForm(f => ({ ...f, recorded_by: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select team member" /></SelectTrigger>
                  <SelectContent>{users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}</SelectContent>
                </Select>
              ) : (
                <Input value={form.recorded_by} onChange={e => setForm(f => ({ ...f, recorded_by: e.target.value }))} />
              )}
            </div>

            <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Record Payment"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}