import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Search, MapPin, Phone, Mail, Users, Building2, ExternalLink, Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

const RELATIONSHIP_COLOR = {
  "Partner Venue": "bg-green-100 text-green-700",
  "Good Terms": "bg-blue-100 text-blue-700",
  "Neutral": "bg-gray-100 text-gray-600",
  "Bad Terms": "bg-red-100 text-red-700",
};

const defaultVenue = {
  venue_name: "", city: "", address: "", contact_person: "", phone: "", email: "",
  guest_capacity: "", room_count: "", venue_type: "Both",
  event_types_supported: [], relationship: "Neutral",
  commission_structure: "", price_range: "Mid-Range", notes: ""
};

const EVENT_TYPES = ["Wedding", "Destination Wedding", "Engagement", "Reception", "Corporate Event", "Birthday", "Anniversary", "Other"];

export default function Venues() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const [relationshipFilter, setRelationshipFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [form, setForm] = useState(defaultVenue);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const load = async () => {
    const data = await base44.entities.Venue.list("-created_date", 200);
    setVenues(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => { setEditingVenue(null); setForm(defaultVenue); setShowForm(true); };
  const openEdit = (v) => { setEditingVenue(v); setForm({ ...defaultVenue, ...v, guest_capacity: v.guest_capacity || "", room_count: v.room_count || "" }); setShowForm(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const data = { ...form, guest_capacity: form.guest_capacity ? Number(form.guest_capacity) : undefined, room_count: form.room_count ? Number(form.room_count) : undefined };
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

  const cities = [...new Set(venues.map(v => v.city).filter(Boolean))];

  const filtered = venues.filter(v => {
    const s = search.toLowerCase();
    const matchSearch = !s || v.venue_name?.toLowerCase().includes(s) || v.city?.toLowerCase().includes(s) || v.contact_person?.toLowerCase().includes(s);
    const matchCity = cityFilter === "all" || v.city === cityFilter;
    const matchRel = relationshipFilter === "all" || v.relationship === relationshipFilter;
    return matchSearch && matchCity && matchRel;
  });

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Venues</h1>
          <p className="text-sm text-muted-foreground mt-1">{venues.length} venues · manage relationships & capacity</p>
        </div>
        <Button onClick={openNew} className="gap-2">
          <Plus className="h-4 w-4" /> Add Venue
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search venues..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={cityFilter} onValueChange={setCityFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder="City" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Cities</SelectItem>
            {cities.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={relationshipFilter} onValueChange={setRelationshipFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Relationship" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {["Partner Venue", "Good Terms", "Neutral", "Bad Terms"].map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium">No venues found</p>
          <Button className="mt-4" onClick={openNew}>Add First Venue</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(v => (
            <div key={v.id} className="rounded-xl border border-border bg-card p-5 space-y-3 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base truncate">{v.venue_name}</h3>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                    <MapPin className="h-3 w-3" />
                    <span>{v.city}{v.address ? ` · ${v.address.slice(0, 30)}...` : ""}</span>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${RELATIONSHIP_COLOR[v.relationship] || "bg-gray-100 text-gray-600"}`}>
                  {v.relationship}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                {v.guest_capacity && (
                  <span className="flex items-center gap-1 bg-secondary rounded-full px-2 py-0.5">
                    <Users className="h-3 w-3" /> {v.guest_capacity.toLocaleString("en-IN")} guests
                  </span>
                )}
                {v.venue_type && (
                  <span className="bg-secondary rounded-full px-2 py-0.5">{v.venue_type}</span>
                )}
                {v.price_range && (
                  <span className="bg-secondary rounded-full px-2 py-0.5">{v.price_range}</span>
                )}
              </div>

              {v.contact_person && (
                <div className="text-xs space-y-1">
                  <p className="font-medium">{v.contact_person}</p>
                  <div className="flex gap-3 text-muted-foreground">
                    {v.phone && <a href={`tel:${v.phone}`} className="flex items-center gap-1 hover:text-foreground"><Phone className="h-3 w-3" />{v.phone}</a>}
                    {v.email && <a href={`mailto:${v.email}`} className="flex items-center gap-1 hover:text-foreground"><Mail className="h-3 w-3" />{v.email}</a>}
                  </div>
                </div>
              )}

              {v.address && (
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(v.venue_name + " " + v.address + " " + v.city)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs text-primary hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> View on Google Maps
                </a>
              )}

              <div className="flex items-center justify-end gap-1 pt-1 border-t border-border/50">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(v)}>
                  <Edit2 className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeletingId(v.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{editingVenue ? "Edit Venue" : "Add Venue"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Venue Name *</Label>
                <Input value={form.venue_name} onChange={e => setForm(f => ({ ...f, venue_name: e.target.value }))} required />
              </div>
              <div>
                <Label>City *</Label>
                <Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} required />
              </div>
              <div>
                <Label>Venue Type</Label>
                <Select value={form.venue_type} onValueChange={v => setForm(f => ({ ...f, venue_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Indoor", "Outdoor", "Both"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>Address</Label>
                <Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Full address for Google Maps" />
              </div>
              <div>
                <Label>Contact Person</Label>
                <Input value={form.contact_person} onChange={e => setForm(f => ({ ...f, contact_person: e.target.value }))} />
              </div>
              <div>
                <Label>Phone</Label>
                <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <Label>Relationship</Label>
                <Select value={form.relationship} onValueChange={v => setForm(f => ({ ...f, relationship: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Partner Venue", "Good Terms", "Neutral", "Bad Terms"].map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Guest Capacity</Label>
                <Input type="number" value={form.guest_capacity} onChange={e => setForm(f => ({ ...f, guest_capacity: e.target.value }))} />
              </div>
              <div>
                <Label>Room Count</Label>
                <Input type="number" value={form.room_count} onChange={e => setForm(f => ({ ...f, room_count: e.target.value }))} />
              </div>
              <div>
                <Label>Price Range</Label>
                <Select value={form.price_range} onValueChange={v => setForm(f => ({ ...f, price_range: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Budget", "Mid-Range", "Premium", "Luxury"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Commission Structure</Label>
                <Input value={form.commission_structure} onChange={e => setForm(f => ({ ...f, commission_structure: e.target.value }))} placeholder="e.g. 10% on bookings" />
              </div>
            </div>

            <div>
              <Label className="mb-2 block">Event Types Supported</Label>
              <div className="flex flex-wrap gap-2">
                {EVENT_TYPES.map(t => (
                  <button key={t} type="button"
                    onClick={() => toggleEventType(t)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${form.event_types_supported?.includes(t) ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-foreground"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : editingVenue ? "Update" : "Add Venue"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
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