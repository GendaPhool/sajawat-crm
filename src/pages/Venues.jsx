import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Search, MapPin, Phone, Mail, Users, Building2, ExternalLink, Edit2, Trash2, Instagram, Globe, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import MobileFullPage from "../components/MobileFullPage";

const RELATIONSHIP_COLOR = {
  "Partner Venue": "bg-green-100 text-green-700",
  "Good Terms": "bg-blue-100 text-blue-700",
  "Neutral": "bg-gray-100 text-gray-600",
  "Bad Terms": "bg-red-100 text-red-700",
};
const PROPERTY_CATEGORIES = ["5 Star Hotel/Resort", "Heritage/Fort", "3 Star Hotel/Resort", "Lawn/Party Plot", "Other"];
const EVENT_TYPES = ["Wedding", "Destination Wedding", "Engagement", "Reception", "Corporate Event", "Birthday", "Anniversary", "Other"];

const defaultVenue = {
  venue_name: "", city: "", address: "", contact_person: "", phone: "", email: "",
  instagram: "", website: "", guest_capacity: "", room_count: "", per_day_rate: "",
  venue_type: "Both", property_category: "", event_types_supported: [], relationship: "Neutral",
  commission_structure: "", price_range: "Mid-Range",
  outside_catering_allowed: false, late_night_music_allowed: false,
  swimming_pool: false, beach_front: false, private_beach_access: false,
  licenses_required: "", rate_quotation_url: "", notes: ""
};

function VenueCard({ venue, selected, onClick }) {
  const BoolBadge = ({ val, label }) => val ? (
    <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full border border-green-100">{label}</span>
  ) : null;
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border p-4 cursor-pointer transition-all hover:shadow-md ${selected ? "border-primary bg-primary/5 shadow-md" : "border-border bg-card hover:border-primary/30"}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm truncate">{venue.venue_name}</h3>
          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
            <MapPin className="h-3 w-3 shrink-0" />
            <span>{venue.city}</span>
            {venue.property_category && <span className="ml-1 bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded text-xs">{venue.property_category}</span>}
          </div>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${RELATIONSHIP_COLOR[venue.relationship] || "bg-gray-100 text-gray-600"}`}>
          {venue.relationship}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground mb-2">
        {venue.guest_capacity && <span className="flex items-center gap-1 bg-secondary rounded-full px-2 py-0.5"><Users className="h-3 w-3" />{venue.guest_capacity.toLocaleString("en-IN")}</span>}
        {venue.per_day_rate && <span className="bg-amber-50 text-amber-700 border border-amber-100 rounded-full px-2 py-0.5 font-medium">₹{Number(venue.per_day_rate).toLocaleString("en-IN")}/day</span>}
        {venue.venue_type && <span className="bg-secondary rounded-full px-2 py-0.5">{venue.venue_type}</span>}
      </div>
      <div className="flex flex-wrap gap-1">
        <BoolBadge val={venue.outside_catering_allowed} label="Catering ✓" />
        <BoolBadge val={venue.late_night_music_allowed} label="Late Music ✓" />
        <BoolBadge val={venue.swimming_pool} label="Pool ✓" />
        <BoolBadge val={venue.beach_front} label="Beach ✓" />
      </div>
    </div>
  );
}

function VenueDetailPane({ venue, onEdit, onDelete }) {
  if (!venue) return null;
  const BoolBadge = ({ val, label }) => val ? (
    <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full border border-green-100">{label}</span>
  ) : null;
  return (
    <div className="flex flex-col h-full">
      <div className="sticky top-0 flex items-center justify-between px-5 py-4 border-b border-border bg-card shrink-0">
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-base truncate">{venue.venue_name}</h2>
          <p className="text-xs text-muted-foreground">{venue.city}{venue.property_category ? ` · ${venue.property_category}` : ""}</p>
        </div>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => onEdit(venue)}>Edit</Button>
          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => onDelete(venue.id)}>Delete</Button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {venue.guest_capacity && <span className="flex items-center gap-1 bg-secondary rounded-full px-2 py-0.5 text-xs"><Users className="h-3 w-3" />{venue.guest_capacity.toLocaleString("en-IN")} guests</span>}
          {venue.per_day_rate && <span className="bg-amber-50 text-amber-700 border border-amber-100 rounded-full px-2 py-0.5 text-xs font-medium">₹{Number(venue.per_day_rate).toLocaleString("en-IN")}/day</span>}
          {venue.venue_type && <span className="bg-secondary rounded-full px-2 py-0.5 text-xs">{venue.venue_type}</span>}
          {venue.price_range && <span className="bg-secondary rounded-full px-2 py-0.5 text-xs">{venue.price_range}</span>}
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${RELATIONSHIP_COLOR[venue.relationship] || "bg-gray-100 text-gray-600"}`}>{venue.relationship}</span>
        </div>

        {venue.contact_person && (
          <div className="rounded-lg bg-secondary/30 p-3 text-sm space-y-1.5">
            <p className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">Contact</p>
            <p className="font-medium">{venue.contact_person}</p>
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              {venue.phone && <a href={`tel:${venue.phone}`} className="flex items-center gap-1 hover:text-foreground"><Phone className="h-3 w-3" />{venue.phone}</a>}
              {venue.email && <a href={`mailto:${venue.email}`} className="flex items-center gap-1 hover:text-foreground"><Mail className="h-3 w-3" />{venue.email}</a>}
              {venue.instagram && <a href={venue.instagram.startsWith("http") ? venue.instagram : `https://instagram.com/${venue.instagram.replace("@","")}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-foreground"><Instagram className="h-3 w-3" />{venue.instagram}</a>}
              {venue.website && <a href={venue.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-foreground"><Globe className="h-3 w-3" />Website</a>}
            </div>
          </div>
        )}

        {(venue.outside_catering_allowed || venue.late_night_music_allowed || venue.swimming_pool || venue.beach_front || venue.private_beach_access) && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Facilities</p>
            <div className="flex flex-wrap gap-1.5">
              <BoolBadge val={venue.outside_catering_allowed} label="Outside Catering ✓" />
              <BoolBadge val={venue.late_night_music_allowed} label="Late Night Music ✓" />
              <BoolBadge val={venue.swimming_pool} label="Swimming Pool ✓" />
              <BoolBadge val={venue.beach_front} label="Beachfront ✓" />
              <BoolBadge val={venue.private_beach_access} label="Private Beach ✓" />
            </div>
          </div>
        )}

        {venue.event_types_supported?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Event Types</p>
            <div className="flex flex-wrap gap-1">{venue.event_types_supported.map(t => <span key={t} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{t}</span>)}</div>
          </div>
        )}

        {venue.commission_structure && (
          <div className="text-sm"><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Commission</p><p>{venue.commission_structure}</p></div>
        )}
        {venue.licenses_required && (
          <div className="text-sm"><p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Licenses Required</p><p>{venue.licenses_required}</p></div>
        )}
        {venue.notes && (
          <div className="rounded-lg bg-secondary/30 p-3 text-sm">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Notes</p>
            <p>{venue.notes}</p>
          </div>
        )}

        <div className="flex gap-3">
          {venue.address && (
            <a href={`https://maps.google.com/?q=${encodeURIComponent(venue.venue_name + " " + venue.address + " " + venue.city)}`} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 text-xs text-primary hover:underline">
              <ExternalLink className="h-3 w-3" /> View on Maps
            </a>
          )}
          {venue.rate_quotation_url && (
            <a href={venue.rate_quotation_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-blue-600 hover:underline">📄 Rate Quotation</a>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Venues() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [showForm, setShowForm] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [form, setForm] = useState(defaultVenue);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [selectedVenue, setSelectedVenue] = useState(null);

  const load = async () => {
    const data = await base44.entities.Venue.list("-created_date", 200);
    setVenues(data);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setEditingVenue(null); setForm(defaultVenue); setShowForm(true); };
  const openEdit = (v) => {
    setEditingVenue(v);
    setForm({ ...defaultVenue, ...v, guest_capacity: v.guest_capacity || "", room_count: v.room_count || "", per_day_rate: v.per_day_rate || "" });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const data = {
      ...form,
      guest_capacity: form.guest_capacity ? Number(form.guest_capacity) : undefined,
      room_count: form.room_count ? Number(form.room_count) : undefined,
      per_day_rate: form.per_day_rate ? Number(form.per_day_rate) : undefined,
    };
    if (editingVenue) {
      await base44.entities.Venue.update(editingVenue.id, data);
    } else {
      await base44.entities.Venue.create(data);
    }
    setSaving(false);
    setShowForm(false);
    load();
  };

  const handleDelete = async (id) => {
    await base44.entities.Venue.delete(id);
    setDeletingId(null);
    if (selectedVenue?.id === id) setSelectedVenue(null);
    load();
  };

  const toggleEventType = (type) => {
    setForm(f => ({
      ...f,
      event_types_supported: f.event_types_supported?.includes(type)
        ? f.event_types_supported.filter(t => t !== type)
        : [...(f.event_types_supported || []), type]
    }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm(f => ({ ...f, rate_quotation_url: file_url }));
    setUploading(false);
  };

  const cities = [...new Set(venues.map(v => v.city).filter(Boolean))];

  let filtered = venues.filter(v => {
    const s = search.toLowerCase();
    const matchSearch = !s || v.venue_name?.toLowerCase().includes(s) || v.city?.toLowerCase().includes(s) || v.contact_person?.toLowerCase().includes(s);
    const matchCity = cityFilter === "all" || v.city === cityFilter;
    const matchCat = categoryFilter === "all" || v.property_category === categoryFilter;
    const matchMin = !priceMin || (v.per_day_rate && v.per_day_rate >= Number(priceMin));
    const matchMax = !priceMax || (v.per_day_rate && v.per_day_rate <= Number(priceMax));
    return matchSearch && matchCity && matchCat && matchMin && matchMax;
  });

  if (sortBy === "price_desc") filtered = [...filtered].sort((a, b) => (b.per_day_rate || 0) - (a.per_day_rate || 0));
  if (sortBy === "price_asc") filtered = [...filtered].sort((a, b) => (a.per_day_rate || 0) - (b.per_day_rate || 0));

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Venues</h1>
          <p className="text-sm text-muted-foreground mt-1">{venues.length} venues · manage relationships & capacity</p>
        </div>
        <Button onClick={openNew} className="gap-2 self-start sm:self-auto">
          <Plus className="h-4 w-4" /> Add Venue
        </Button>
      </div>

      {/* Filters */}
      <div className="space-y-2 shrink-0">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search venues..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Sort" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="default">Default Order</SelectItem>
              <SelectItem value="price_desc">Rate: High → Low</SelectItem>
              <SelectItem value="price_asc">Rate: Low → High</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={cityFilter} onValueChange={setCityFilter}>
            <SelectTrigger className="w-36 h-8 text-xs"><SelectValue placeholder="City" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Cities</SelectItem>
              {cities.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-48 h-8 text-xs"><SelectValue placeholder="Property Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {PROPERTY_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1">
            <Input placeholder="Min ₹/day" value={priceMin} onChange={e => setPriceMin(e.target.value)} className="w-28 h-8 text-xs" type="number" />
            <span className="text-xs text-muted-foreground">–</span>
            <Input placeholder="Max ₹/day" value={priceMax} onChange={e => setPriceMax(e.target.value)} className="w-28 h-8 text-xs" type="number" />
          </div>
        </div>
      </div>

      {/* Side-by-side layout */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium">No venues found</p>
          <Button className="mt-4" onClick={openNew}>Add First Venue</Button>
        </div>
      ) : (
        <div className="flex gap-4 flex-1 min-h-0">
          {/* Card list */}
          <div className={`flex flex-col gap-2 overflow-y-auto transition-all duration-300 ${selectedVenue ? "w-full md:w-80 lg:w-96 shrink-0" : "w-full"}`}>
            {filtered.map(v => (
              <VenueCard
                key={v.id}
                venue={v}
                selected={selectedVenue?.id === v.id}
                onClick={() => setSelectedVenue(prev => prev?.id === v.id ? null : v)}
              />
            ))}
          </div>

          {/* Detail pane - desktop only */}
          {selectedVenue && (
            <div className="hidden md:flex flex-1 rounded-xl border border-border bg-card overflow-hidden min-h-[500px]">
              <VenueDetailPane venue={selectedVenue} onEdit={openEdit} onDelete={(id) => setDeletingId(id)} />
            </div>
          )}
        </div>
      )}

      {/* Mobile full-page detail */}
      <MobileFullPage open={!!selectedVenue} onClose={() => setSelectedVenue(null)}>
        <VenueDetailPane venue={selectedVenue} onEdit={(v) => { setSelectedVenue(null); openEdit(v); }} onDelete={(id) => { setSelectedVenue(null); setDeletingId(id); }} />
      </MobileFullPage>

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{editingVenue ? "Edit Venue" : "Add Venue"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Label>Venue Name *</Label><Input value={form.venue_name} onChange={e => setForm(f => ({ ...f, venue_name: e.target.value }))} required /></div>
              <div><Label>City *</Label><Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} required /></div>
              <div>
                <Label>Property Category</Label>
                <Select value={form.property_category} onValueChange={v => setForm(f => ({ ...f, property_category: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>{PROPERTY_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="col-span-2"><Label>Address</Label><Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Full address for Google Maps" /></div>
              <div>
                <Label>Venue Type</Label>
                <Select value={form.venue_type} onValueChange={v => setForm(f => ({ ...f, venue_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Indoor", "Outdoor", "Both"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Relationship</Label>
                <Select value={form.relationship} onValueChange={v => setForm(f => ({ ...f, relationship: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Partner Venue", "Good Terms", "Neutral", "Bad Terms"].map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Guest Capacity</Label><Input type="number" value={form.guest_capacity} onChange={e => setForm(f => ({ ...f, guest_capacity: e.target.value }))} /></div>
              <div><Label>Room Count</Label><Input type="number" value={form.room_count} onChange={e => setForm(f => ({ ...f, room_count: e.target.value }))} /></div>
              <div><Label>Approx Per Day Rate (₹)</Label><Input type="number" value={form.per_day_rate} onChange={e => setForm(f => ({ ...f, per_day_rate: e.target.value }))} placeholder="e.g. 150000" /></div>
              <div>
                <Label>Price Range</Label>
                <Select value={form.price_range} onValueChange={v => setForm(f => ({ ...f, price_range: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Budget", "Mid-Range", "Premium", "Luxury"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contact Details</p>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Contact Person</Label><Input value={form.contact_person} onChange={e => setForm(f => ({ ...f, contact_person: e.target.value }))} /></div>
              <div><Label>Phone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div><Label>Email</Label><Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div><Label>Instagram</Label><Input value={form.instagram} onChange={e => setForm(f => ({ ...f, instagram: e.target.value }))} placeholder="@handle or URL" /></div>
              <div className="col-span-2"><Label>Website</Label><Input value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://..." /></div>
            </div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Facilities & Permissions</p>
            <div className="grid grid-cols-2 gap-3">
              {[["outside_catering_allowed", "Outside Catering Allowed?"], ["late_night_music_allowed", "Late Night Music Allowed?"], ["swimming_pool", "Has Swimming Pool?"], ["beach_front", "Beach Front?"], ["private_beach_access", "Private Beach Access?"]].map(([key, label]) => (
                <div key={key} className="flex items-center justify-between rounded-lg border border-border p-3">
                  <Label className="text-sm">{label}</Label>
                  <Switch checked={!!form[key]} onCheckedChange={v => setForm(f => ({ ...f, [key]: v }))} />
                </div>
              ))}
            </div>
            <div><Label>Licenses Required</Label><Input value={form.licenses_required} onChange={e => setForm(f => ({ ...f, licenses_required: e.target.value }))} placeholder="PPL, Liquor, Forest Dept, Other..." /></div>
            <div><Label>Commission Structure</Label><Input value={form.commission_structure} onChange={e => setForm(f => ({ ...f, commission_structure: e.target.value }))} placeholder="e.g. 10% on bookings" /></div>
            <div>
              <Label>Attach Rate Quotation</Label>
              <div className="mt-1 flex items-center gap-3">
                <label className="cursor-pointer flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-sm hover:bg-secondary transition-colors">
                  <input type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.jpg,.png,.xlsx,.doc,.docx" />
                  <Upload className="h-4 w-4" />
                  {uploading ? "Uploading..." : "Upload File"}
                </label>
                {form.rate_quotation_url && <a href={form.rate_quotation_url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">📄 View File</a>}
              </div>
            </div>
            <div>
              <Label className="mb-2 block">Event Types Supported</Label>
              <div className="flex flex-wrap gap-2">
                {EVENT_TYPES.map(t => (
                  <button key={t} type="button" onClick={() => toggleEventType(t)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${form.event_types_supported?.includes(t) ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-foreground"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : editingVenue ? "Update" : "Add Venue"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete Venue?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setDeletingId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => handleDelete(deletingId)}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}