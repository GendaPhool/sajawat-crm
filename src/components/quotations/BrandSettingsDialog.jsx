import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { base44 } from "@/api/base44Client";
import { Image, Instagram, Globe, Mail, Phone, Facebook, MessageCircle } from "lucide-react";

export default function BrandSettingsDialog({ open, onOpenChange, brand, onSaved }) {
  const [form, setForm] = useState({
    logo_url: "", company_name: "", tagline: "", email: "", phone: "",
    address: "", gst_number: "", website: "", instagram: "", facebook: "",
    whatsapp: "", default_tc: ""
  });
  const [logoUploading, setLogoUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (brand) {
      setForm({
        logo_url: brand.logo_url || "",
        company_name: brand.company_name || "",
        tagline: brand.tagline || "",
        email: brand.email || "",
        phone: brand.phone || "",
        address: brand.address || "",
        gst_number: brand.gst_number || "",
        website: brand.website || "",
        instagram: brand.instagram || "",
        facebook: brand.facebook || "",
        whatsapp: brand.whatsapp || "",
        default_tc: brand.default_tc || "",
      });
    }
  }, [brand, open]);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm(f => ({ ...f, logo_url: file_url }));
    setLogoUploading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    if (brand?.id) {
      await base44.entities.BrandSettings.update(brand.id, form);
    } else {
      await base44.entities.BrandSettings.create(form);
    }
    setSaving(false);
    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Brand Settings</DialogTitle>
          <p className="text-sm text-muted-foreground">Appears on all quotations sent to clients.</p>
        </DialogHeader>

        <div className="space-y-5">
          {/* Logo */}
          <div>
            <Label>Company Logo</Label>
            <div className="mt-2 flex items-center gap-4">
              {form.logo_url ? (
                <img src={form.logo_url} alt="logo" className="h-16 w-16 object-contain rounded-lg border border-border bg-secondary/30" />
              ) : (
                <div className="h-16 w-16 rounded-lg border border-dashed border-border flex items-center justify-center bg-secondary/30">
                  <Image className="h-6 w-6 text-muted-foreground" />
                </div>
              )}
              <label className="cursor-pointer">
                <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-sm hover:bg-secondary transition-colors">
                  <Image className="h-4 w-4" />
                  {logoUploading ? "Uploading..." : "Upload Logo"}
                </div>
              </label>
              {form.logo_url && (
                <button onClick={() => setForm(f => ({ ...f, logo_url: "" }))} className="text-xs text-destructive hover:underline">Remove</button>
              )}
            </div>
          </div>

          {/* Brand info */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Brand Identity</p>
            <div>
              <Label>Brand Headline / Company Name</Label>
              <Input value={form.company_name} onChange={e => setForm(f => ({ ...f, company_name: e.target.value }))} placeholder="e.g. Sajawat by Genda Phool" className="mt-1" />
            </div>
            <div>
              <Label>Tagline</Label>
              <Input value={form.tagline} onChange={e => setForm(f => ({ ...f, tagline: e.target.value }))} placeholder="e.g. Crafting Memories, One Event at a Time" className="mt-1" />
            </div>
          </div>

          {/* Address & GST */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Business Details</p>
            <div>
              <Label>Address</Label>
              <Textarea value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Full business address" rows={2} className="mt-1" />
            </div>
            <div>
              <Label>GST Number</Label>
              <Input value={form.gst_number} onChange={e => setForm(f => ({ ...f, gst_number: e.target.value }))} placeholder="GST registration number" className="mt-1" />
            </div>
          </div>

          {/* Contact & Social */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contact & Social</p>
            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                <Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="contact@company.com" />
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91 XXXXXXXXXX" />
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-green-600 shrink-0" />
                <Input value={form.whatsapp} onChange={e => setForm(f => ({ ...f, whatsapp: e.target.value }))} placeholder="WhatsApp number (e.g. 919XXXXXXXXX)" />
              </div>
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
                <Input value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://yourwebsite.com" />
              </div>
              <div className="flex items-center gap-2">
                <Instagram className="h-4 w-4 text-pink-600 shrink-0" />
                <Input value={form.instagram} onChange={e => setForm(f => ({ ...f, instagram: e.target.value }))} placeholder="@yourhandle or full URL" />
              </div>
              <div className="flex items-center gap-2">
                <Facebook className="h-4 w-4 text-blue-600 shrink-0" />
                <Input value={form.facebook} onChange={e => setForm(f => ({ ...f, facebook: e.target.value }))} placeholder="Facebook page URL" />
              </div>
            </div>
          </div>

          {/* Default T&C */}
          <div>
            <Label>Default Terms & Conditions</Label>
            <p className="text-xs text-muted-foreground mb-1">Auto-applied to all new quotations.</p>
            <Textarea value={form.default_tc} onChange={e => setForm(f => ({ ...f, default_tc: e.target.value }))} rows={5} placeholder="1. This quotation is valid for 15 days..." />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save Settings"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}