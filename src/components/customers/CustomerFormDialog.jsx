import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const defaultCustomer = {
  client_name: "", phone: "", email: "", company_name: "",
  gst_number: "", billing_address: "", city: "", notes: ""
};

export default function CustomerFormDialog({ open, onOpenChange, customer, onSave }) {
  const [form, setForm] = useState(defaultCustomer);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(customer ? { ...defaultCustomer, ...customer } : defaultCustomer);
  }, [customer, open]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">{customer?.id ? "Edit Customer" : "Add Customer"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Client Name *</Label>
            <Input value={form.client_name} onChange={e => set("client_name", e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Phone *</Label>
              <Input value={form.phone} onChange={e => set("phone", e.target.value)} required />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={e => set("email", e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Company Name</Label>
            <Input value={form.company_name} onChange={e => set("company_name", e.target.value)} placeholder="For corporate clients" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>GST Number</Label>
              <Input value={form.gst_number} onChange={e => set("gst_number", e.target.value)} />
            </div>
            <div>
              <Label>City</Label>
              <Input value={form.city} onChange={e => set("city", e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Billing Address</Label>
            <Textarea value={form.billing_address} onChange={e => set("billing_address", e.target.value)} rows={2} />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={e => set("notes", e.target.value)} rows={2} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : customer?.id ? "Update" : "Add Customer"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}