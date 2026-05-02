import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  User, Building2, Image, Mail, Phone, Globe,
  Instagram, Facebook, MessageCircle, FileText, Save, CheckCircle2
} from "lucide-react";

function Section({ title, icon: Icon, children }) {
  return (
    <div className="bg-card rounded-xl border border-border p-5 space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-border">
        <div className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export default function Settings() {
  const [user, setUser] = useState(null);
  const [brand, setBrand] = useState(null);
  const [profileForm, setProfileForm] = useState({ full_name: "", avatar_url: "" });
  const [brandForm, setBrandForm] = useState({
    logo_url: "", company_name: "", tagline: "", email: "", phone: "",
    address: "", gst_number: "", website: "", instagram: "", facebook: "",
    whatsapp: "", default_tc: ""
  });
  const [saving, setSaving] = useState(null); // 'profile' | 'brand' | null
  const [saved, setSaved] = useState(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  useEffect(() => {
    const load = async () => {
      const [me, brands] = await Promise.all([
        base44.auth.me(),
        base44.entities.BrandSettings.list().catch(() => []),
      ]);
      setUser(me);
      setProfileForm({ full_name: me.full_name || "", avatar_url: me.avatar_url || "" });
      if (brands[0]) {
        setBrand(brands[0]);
        setBrandForm({
          logo_url: brands[0].logo_url || "",
          company_name: brands[0].company_name || "",
          tagline: brands[0].tagline || "",
          email: brands[0].email || "",
          phone: brands[0].phone || "",
          address: brands[0].address || "",
          gst_number: brands[0].gst_number || "",
          website: brands[0].website || "",
          instagram: brands[0].instagram || "",
          facebook: brands[0].facebook || "",
          whatsapp: brands[0].whatsapp || "",
          default_tc: brands[0].default_tc || "",
        });
      }
    };
    load();
  }, []);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setProfileForm(f => ({ ...f, avatar_url: file_url }));
    setAvatarUploading(false);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setBrandForm(f => ({ ...f, logo_url: file_url }));
    setLogoUploading(false);
  };

  const saveProfile = async () => {
    setSaving("profile");
    await base44.auth.updateMe({ avatar_url: profileForm.avatar_url });
    setSaving(null);
    setSaved("profile");
    setTimeout(() => setSaved(null), 2500);
  };

  const saveBrand = async () => {
    setSaving("brand");
    if (brand?.id) {
      await base44.entities.BrandSettings.update(brand.id, brandForm);
    } else {
      const created = await base44.entities.BrandSettings.create(brandForm);
      setBrand(created);
    }
    setSaving(null);
    setSaved("brand");
    setTimeout(() => setSaved(null), 2500);
  };

  const SaveButton = ({ section }) => (
    <div className="flex justify-end pt-2 border-t border-border">
      <Button onClick={section === "profile" ? saveProfile : saveBrand} disabled={saving === section} className="gap-2">
        {saved === section ? (
          <><CheckCircle2 className="h-4 w-4 text-green-400" /> Saved!</>
        ) : saving === section ? (
          "Saving..."
        ) : (
          <><Save className="h-4 w-4" /> Save Changes</>
        )}
      </Button>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight font-display">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your profile and company details</p>
      </div>

      {/* Profile Settings */}
      <Section title="My Profile" icon={User}>
        <div className="flex items-center gap-5">
          {profileForm.avatar_url ? (
            <img src={profileForm.avatar_url} alt="avatar" className="h-16 w-16 rounded-full object-cover border-2 border-border" />
          ) : (
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center border-2 border-border">
              <span className="text-xl font-bold text-primary">
                {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
              </span>
            </div>
          )}
          <div className="space-y-1">
            <label className="cursor-pointer">
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-secondary transition-colors cursor-pointer">
                <Image className="h-3.5 w-3.5" />
                {avatarUploading ? "Uploading..." : "Upload Photo"}
              </div>
            </label>
            {profileForm.avatar_url && (
              <button onClick={() => setProfileForm(f => ({ ...f, avatar_url: "" }))} className="block text-xs text-destructive hover:underline">
                Remove photo
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Full Name</Label>
            <div className="mt-1 h-9 flex items-center px-3 rounded-md border border-border bg-secondary/30 text-sm text-muted-foreground">
              {user?.full_name || "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Name is managed by your account</p>
          </div>
          <div>
            <Label>Email</Label>
            <div className="mt-1 h-9 flex items-center px-3 rounded-md border border-border bg-secondary/30 text-sm text-muted-foreground">
              {user?.email || "—"}
            </div>
          </div>
          <div>
            <Label>Role</Label>
            <div className="mt-1 h-9 flex items-center px-3 rounded-md border border-border bg-secondary/30 text-sm capitalize text-muted-foreground">
              {user?.role || "—"}
            </div>
          </div>
        </div>

        <SaveButton section="profile" />
      </Section>

      {/* Company / Brand Settings */}
      <Section title="Company & Brand" icon={Building2}>
        {/* Logo */}
        <div>
          <Label>Company Logo</Label>
          <div className="mt-2 flex items-center gap-4">
            {brandForm.logo_url ? (
              <img src={brandForm.logo_url} alt="logo" className="h-16 w-16 object-contain rounded-xl border border-border bg-secondary/30" />
            ) : (
              <div className="h-16 w-16 rounded-xl border-2 border-dashed border-border flex items-center justify-center bg-secondary/20">
                <Image className="h-6 w-6 text-muted-foreground" />
              </div>
            )}
            <div className="space-y-1">
              <label className="cursor-pointer">
                <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-secondary transition-colors cursor-pointer">
                  <Image className="h-3.5 w-3.5" />
                  {logoUploading ? "Uploading..." : "Upload Logo"}
                </div>
              </label>
              {brandForm.logo_url && (
                <button onClick={() => setBrandForm(f => ({ ...f, logo_url: "" }))} className="block text-xs text-destructive hover:underline">
                  Remove logo
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Label>Company / Brand Name</Label>
            <Input className="mt-1" value={brandForm.company_name} onChange={e => setBrandForm(f => ({ ...f, company_name: e.target.value }))} placeholder="e.g. Sajawat by Genda Phool" />
          </div>
          <div className="md:col-span-2">
            <Label>Tagline</Label>
            <Input className="mt-1" value={brandForm.tagline} onChange={e => setBrandForm(f => ({ ...f, tagline: e.target.value }))} placeholder="e.g. Crafting Memories, One Event at a Time" />
          </div>
          <div className="md:col-span-2">
            <Label>Business Address</Label>
            <Textarea className="mt-1" rows={2} value={brandForm.address} onChange={e => setBrandForm(f => ({ ...f, address: e.target.value }))} placeholder="Full address" />
          </div>
          <div>
            <Label>GST Number</Label>
            <Input className="mt-1" value={brandForm.gst_number} onChange={e => setBrandForm(f => ({ ...f, gst_number: e.target.value }))} placeholder="GST registration number" />
          </div>
        </div>
      </Section>

      {/* Contact & Social */}
      <Section title="Contact & Social Media" icon={Globe}>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="flex-1">
              <Label className="text-xs text-muted-foreground">Email</Label>
              <Input className="mt-0.5" value={brandForm.email} onChange={e => setBrandForm(f => ({ ...f, email: e.target.value }))} placeholder="contact@company.com" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="flex-1">
              <Label className="text-xs text-muted-foreground">Phone</Label>
              <Input className="mt-0.5" value={brandForm.phone} onChange={e => setBrandForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91 XXXXXXXXXX" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <MessageCircle className="h-4 w-4 text-green-600 shrink-0" />
            <div className="flex-1">
              <Label className="text-xs text-muted-foreground">WhatsApp</Label>
              <Input className="mt-0.5" value={brandForm.whatsapp} onChange={e => setBrandForm(f => ({ ...f, whatsapp: e.target.value }))} placeholder="919XXXXXXXXX" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="flex-1">
              <Label className="text-xs text-muted-foreground">Website</Label>
              <Input className="mt-0.5" value={brandForm.website} onChange={e => setBrandForm(f => ({ ...f, website: e.target.value }))} placeholder="https://yourwebsite.com" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Instagram className="h-4 w-4 text-pink-500 shrink-0" />
            <div className="flex-1">
              <Label className="text-xs text-muted-foreground">Instagram</Label>
              <Input className="mt-0.5" value={brandForm.instagram} onChange={e => setBrandForm(f => ({ ...f, instagram: e.target.value }))} placeholder="@yourhandle or full URL" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Facebook className="h-4 w-4 text-blue-600 shrink-0" />
            <div className="flex-1">
              <Label className="text-xs text-muted-foreground">Facebook</Label>
              <Input className="mt-0.5" value={brandForm.facebook} onChange={e => setBrandForm(f => ({ ...f, facebook: e.target.value }))} placeholder="Facebook page URL" />
            </div>
          </div>
        </div>
        <SaveButton section="brand" />
      </Section>

      {/* Default Terms & Conditions */}
      <Section title="Default Terms & Conditions" icon={FileText}>
        <p className="text-xs text-muted-foreground -mt-1">Auto-applied to all new quotations created.</p>
        <Textarea
          rows={6}
          value={brandForm.default_tc}
          onChange={e => setBrandForm(f => ({ ...f, default_tc: e.target.value }))}
          placeholder={`1. This quotation is valid for 15 days from the date of issue.\n2. 50% advance required to confirm booking.\n3. Balance due 7 days before event.`}
        />
        <SaveButton section="brand" />
      </Section>
    </div>
  );
}