import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const defaultVendor = {
  vendor_name: "", category: "Decor", city: "", state: "", pin_code: "", contact_person: "",
  phone: "", email: "", second_contact_name: "", second_contact_phone: "",
  price_range: "Mid-Range", gst_number: "", bank_account_name: "",
  bank_account_number: "", ifsc_code: "", upi_id: "", office_address: "", notes: ""
};

export default function VendorFormDialog({ open, onOpenChange, vendor, onSave }) {
  const [form, setForm] = useState(defaultVendor);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(vendor ? { ...defaultVendor, ...vendor } : defaultVendor);
  }, [vendor, open]);

  const f = (key) => ({ value: form[key], onChange: e => setForm(prev => ({ ...prev, [key]: e.target.value })) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">{vendor ? "Edit Vendor" : "Add Vendor"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Tabs defaultValue="basic">
            <TabsList className="w-full">
              <TabsTrigger value="basic" className="flex-1">Basic Info</TabsTrigger>
              <TabsTrigger value="banking" className="flex-1">Banking & GST</TabsTrigger>
            </TabsList>
            <TabsContent value="basic" className="space-y-4 pt-3">
              <div>
                <Label>Vendor Name *</Label>
                <Input {...f("vendor_name")} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Category *</Label>
                  <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Decor", "Venue", "Catering", "Photography", "Videography", "Travel", "Artists", "Logistics", "Florist", "Lighting", "Sound", "Makeup", "Other"].map(c => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Price Range</Label>
                  <Select value={form.price_range} onValueChange={v => setForm(p => ({ ...p, price_range: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Budget", "Mid-Range", "Premium", "Luxury"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-1"><Label>City</Label><Input {...f("city")} /></div>
                <div><Label>State</Label><Input {...f("state")} /></div>
                <div><Label>PIN Code</Label><Input {...f("pin_code")} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Primary Contact</Label><Input {...f("contact_person")} /></div>
                <div><Label>Primary Phone</Label><Input {...f("phone")} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Second Contact</Label><Input {...f("second_contact_name")} /></div>
                <div><Label>Second Phone</Label><Input {...f("second_contact_phone")} /></div>
              </div>
              <div><Label>Email</Label><Input type="email" {...f("email")} /></div>
              <div><Label>Office Address</Label><Textarea {...f("office_address")} rows={2} /></div>
              <div><Label>Notes</Label><Textarea {...f("notes")} rows={2} /></div>
            </TabsContent>
            <TabsContent value="banking" className="space-y-4 pt-3">
              <div><Label>GST Number</Label><Input {...f("gst_number")} placeholder="22AAAAA0000A1Z5" /></div>
              <div><Label>Bank Account Name</Label><Input {...f("bank_account_name")} /></div>
              <div><Label>Bank Account Number</Label><Input {...f("bank_account_number")} /></div>
              <div><Label>IFSC Code</Label><Input {...f("ifsc_code")} placeholder="SBIN0000123" /></div>
              <div><Label>UPI ID</Label><Input {...f("upi_id")} placeholder="vendor@upi" /></div>
            </TabsContent>
          </Tabs>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : vendor ? "Update" : "Add"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}