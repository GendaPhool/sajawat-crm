import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const STATUSES = ["Fresh", "Converted to Opportunity", "Lost"];

const defaultLead = {
  client_name: "", phone: "", email: "", city: "", event_date: "",
  event_type: "", guest_count: "", estimated_budget: "", lead_source: "",
  lead_owner: "", lead_status: "Fresh", notes: "", loss_reason: ""
};

export default function LeadFormDialog({ open, onOpenChange, lead, onSave, users = [] }) {
  const [form, setForm] = useState(defaultLead);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (lead) {
      setForm({ ...defaultLead, ...lead, guest_count: lead.guest_count || "", estimated_budget: lead.estimated_budget || "" });
    } else {
      setForm(defaultLead);
    }
  }, [lead, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave({
      ...form,
      guest_count: form.guest_count ? Number(form.guest_count) : undefined,
      estimated_budget: form.estimated_budget ? Number(form.estimated_budget) : undefined,
    });
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">{lead ? "Edit Lead" : "Add New Lead"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Client Name *</Label>
              <Input value={form.client_name} onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))} required />
            </div>
            <div>
              <Label>Phone *</Label>
              <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div>
              <Label>City</Label>
              <Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
            </div>
            <div>
              <Label>Event Date</Label>
              <Input type="date" value={form.event_date} onChange={e => setForm(f => ({ ...f, event_date: e.target.value }))} />
            </div>
            <div>
              <Label>Event Type</Label>
              <Select value={form.event_type} onValueChange={v => setForm(f => ({ ...f, event_type: v }))}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  {["Wedding", "Destination Wedding", "Engagement", "Reception", "Corporate Event", "Birthday", "Anniversary", "Other"].map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Guest Count</Label>
              <Input type="number" value={form.guest_count} onChange={e => setForm(f => ({ ...f, guest_count: e.target.value }))} />
            </div>
            <div>
              <Label>Estimated Budget (₹)</Label>
              <Input type="number" value={form.estimated_budget} onChange={e => setForm(f => ({ ...f, estimated_budget: e.target.value }))} />
            </div>
            <div>
              <Label>Lead Source</Label>
              <Select value={form.lead_source} onValueChange={v => setForm(f => ({ ...f, lead_source: v }))}>
                <SelectTrigger><SelectValue placeholder="Select source" /></SelectTrigger>
                <SelectContent>
                  {["Meta Ads", "Instagram", "Website", "Google Sheets", "Referral", "Walk-in", "Manual Entry"].map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Lead Owner</Label>
              {users.length > 0 ? (
                <Select value={form.lead_owner} onValueChange={v => setForm(f => ({ ...f, lead_owner: v }))}>
                  <SelectTrigger><SelectValue placeholder="Assign owner" /></SelectTrigger>
                  <SelectContent>
                    {users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input value={form.lead_owner} onChange={e => setForm(f => ({ ...f, lead_owner: e.target.value }))} />
              )}
            </div>
            <div>
              <Label>Lead Status</Label>
              <Select value={form.lead_status} onValueChange={v => setForm(f => ({ ...f, lead_status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {form.lead_status === "Lost" && (
              <div className="col-span-2">
                <Label>Loss Reason</Label>
                <Input value={form.loss_reason} onChange={e => setForm(f => ({ ...f, loss_reason: e.target.value }))} placeholder="Why was this lead lost?" />
              </div>
            )}
            <div className="col-span-2">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : lead ? "Update" : "Create"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}