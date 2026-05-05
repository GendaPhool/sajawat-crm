import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Search, Send, Settings, Users, CheckCircle2, XCircle, HelpCircle, Download, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import StatusBadge from "../components/StatusBadge";

const RSVP_STATUSES = ["Invited", "Confirmed", "Declined", "Maybe", "Not Responded"];
const RSVP_COLORS = {
  "Confirmed": "bg-green-100 text-green-700",
  "Declined": "bg-red-100 text-red-700",
  "Maybe": "bg-amber-100 text-amber-700",
  "Invited": "bg-blue-100 text-blue-700",
  "Not Responded": "bg-gray-100 text-gray-600",
};

const defaultGuest = {
  event_id: "", event_name: "", guest_name: "", phone: "", email: "",
  group_name: "", side: "Other", rsvp_status: "Invited",
  meal_preference: "No Preference", attending_functions: [],
  plus_ones: 0, accommodation_required: false, notes: ""
};

function StatCard({ label, value, color }) {
  return (
    <div className={`rounded-xl border border-border p-4 ${color}`}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
}

export default function RSVP() {
  const { toast } = useToast();
  const [guests, setGuests] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventFunctions, setEventFunctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [editingGuest, setEditingGuest] = useState(null);
  const [form, setForm] = useState(defaultGuest);
  const [saving, setSaving] = useState(false);

  // WhatsApp
  const [showWAConfig, setShowWAConfig] = useState(false);
  const [waConfig, setWaConfig] = useState(null);
  const [waForm, setWaForm] = useState({ api_provider: "Meta (Official)", phone_number_id: "", access_token: "", from_number: "", template_name: "", is_active: false });
  const [showBulkSend, setShowBulkSend] = useState(false);
  const [bulkMessage, setBulkMessage] = useState("Dear {name}, you are cordially invited to our event. Please confirm your attendance. Thank you!");
  const [sendingWA, setSendingWA] = useState(false);
  const [selectedForSend, setSelectedForSend] = useState([]);

  // Event search in form
  const [eventSearch, setEventSearch] = useState("");
  const [showEventDrop, setShowEventDrop] = useState(false);

  const load = async () => {
    const [gData, eData, efData, waData] = await Promise.all([
      base44.entities.Guest.list("-created_date", 500).catch(() => []),
      base44.entities.Event.list("-created_date", 200).catch(() => []),
      base44.entities.EventFunction.list("-created_date", 500).catch(() => []),
      base44.entities.WhatsAppConfig.list().catch(() => []),
    ]);
    setGuests(gData);
    setEvents(eData);
    setEventFunctions(efData);
    if (waData.length > 0) {
      setWaConfig(waData[0]);
      setWaForm({ ...waData[0] });
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => { setEditingGuest(null); setForm({ ...defaultGuest, event_id: eventFilter !== "all" ? eventFilter : "" }); setEventSearch(""); setShowGuestForm(true); };
  const openEdit = (g) => { setEditingGuest(g); setForm({ ...defaultGuest, ...g }); setEventSearch(g.event_name || ""); setShowGuestForm(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    if (editingGuest) {
      await base44.entities.Guest.update(editingGuest.id, form);
    } else {
      await base44.entities.Guest.create(form);
    }
    setSaving(false);
    setShowGuestForm(false);
    load();
  };

  const handleDelete = async (id) => {
    await base44.entities.Guest.delete(id);
    load();
  };

  const handleUpdateRSVP = async (guest, status) => {
    await base44.entities.Guest.update(guest.id, { rsvp_status: status });
    load();
  };

  const handleSaveWAConfig = async (e) => {
    e.preventDefault();
    if (waConfig?.id) {
      await base44.entities.WhatsAppConfig.update(waConfig.id, waForm);
    } else {
      const created = await base44.entities.WhatsAppConfig.create(waForm);
      setWaConfig(created);
    }
    toast({ title: "WhatsApp config saved" });
    setShowWAConfig(false);
    load();
  };

  // Send WhatsApp via Meta official API
  const sendWhatsAppMessage = async (phone, name, message) => {
    if (!waConfig?.is_active || !waConfig?.access_token || !waConfig?.phone_number_id) return false;
    const body = message.replace("{name}", name);
    const payload = {
      messaging_product: "whatsapp",
      to: phone.replace(/[^0-9]/g, ""),
      type: "text",
      text: { body }
    };
    const res = await fetch(`https://graph.facebook.com/v18.0/${waConfig.phone_number_id}/messages`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${waConfig.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => null);
    return res?.ok;
  };

  const handleBulkSend = async () => {
    if (selectedForSend.length === 0) { toast({ title: "No guests selected", variant: "destructive" }); return; }
    setSendingWA(true);
    let sent = 0;
    for (const guestId of selectedForSend) {
      const guest = guests.find(g => g.id === guestId);
      if (!guest?.phone) continue;
      const ok = await sendWhatsAppMessage(guest.phone, guest.guest_name, bulkMessage);
      if (ok) {
        await base44.entities.Guest.update(guest.id, { whatsapp_sent: true, whatsapp_sent_at: new Date().toISOString() });
        sent++;
      }
    }
    setSendingWA(false);
    setShowBulkSend(false);
    setSelectedForSend([]);
    toast({ title: `WhatsApp sent to ${sent} guests` });
    load();
  };

  // CSV import
  const handleCSVImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.trim().split("\n");
    const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
    const rows = lines.slice(1).map(line => {
      const vals = line.split(",");
      const obj = {};
      headers.forEach((h, i) => { obj[h] = vals[i]?.replace(/^"|"$/g, "").trim() ?? ""; });
      return obj;
    });
    const targetEvent = events.find(ev => ev.id === eventFilter);
    const toCreate = rows.filter(r => r.guest_name).map(r => ({
      ...defaultGuest,
      guest_name: r.guest_name || r.name || "",
      phone: r.phone || r.mobile || "",
      email: r.email || "",
      group_name: r.group_name || r.group || "",
      side: r.side || "Other",
      event_id: eventFilter !== "all" ? eventFilter : "",
      event_name: targetEvent?.event_name || "",
    }));
    await base44.entities.Guest.bulkCreate(toCreate);
    toast({ title: `${toCreate.length} guests imported` });
    load();
  };

  // CSV export
  const exportCSV = () => {
    const rows = filtered.map(g => ({
      guest_name: g.guest_name, phone: g.phone, email: g.email, group_name: g.group_name,
      side: g.side, rsvp_status: g.rsvp_status, meal_preference: g.meal_preference,
      plus_ones: g.plus_ones, accommodation_required: g.accommodation_required, notes: g.notes
    }));
    const keys = Object.keys(rows[0] || {});
    const csv = [keys.join(","), ...rows.map(r => keys.map(k => `"${r[k] ?? ""}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "guests.csv"; a.click();
  };

  const functions = eventFilter !== "all" ? eventFunctions.filter(f => f.event_id === eventFilter) : [];

  let filtered = guests.filter(g => {
    const matchSearch = !search || g.guest_name?.toLowerCase().includes(search.toLowerCase()) || g.phone?.includes(search) || g.group_name?.toLowerCase().includes(search.toLowerCase());
    const matchEvent = eventFilter === "all" || g.event_id === eventFilter;
    const matchStatus = statusFilter === "all" || g.rsvp_status === statusFilter;
    return matchSearch && matchEvent && matchStatus;
  });

  const stats = {
    total: filtered.length,
    confirmed: filtered.filter(g => g.rsvp_status === "Confirmed").length,
    declined: filtered.filter(g => g.rsvp_status === "Declined").length,
    pending: filtered.filter(g => ["Invited", "Not Responded", "Maybe"].includes(g.rsvp_status)).length,
    totalAttending: filtered.filter(g => g.rsvp_status === "Confirmed").reduce((s, g) => s + 1 + (g.plus_ones || 0), 0),
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">RSVP & Guest Management</h1>
          <p className="text-sm text-muted-foreground mt-1">{guests.length} guests across all events</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={() => setShowWAConfig(true)}>
            <Settings className="h-4 w-4" /> WhatsApp Setup
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={exportCSV}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <label className="cursor-pointer">
            <input type="file" accept=".csv" className="hidden" onChange={handleCSVImport} />
            <Button variant="outline" size="sm" className="gap-2" asChild>
              <span><Upload className="h-4 w-4" /> Import CSV</span>
            </Button>
          </label>
          <Button onClick={openNew} className="gap-2">
            <Plus className="h-4 w-4" /> Add Guest
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatCard label="Total Guests" value={stats.total} color="bg-card" />
        <StatCard label="Confirmed" value={stats.confirmed} color="bg-green-50" />
        <StatCard label="Declined" value={stats.declined} color="bg-red-50" />
        <StatCard label="Pending" value={stats.pending} color="bg-amber-50" />
        <StatCard label="Attending (incl. +1s)" value={stats.totalAttending} color="bg-blue-50" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search guests, groups..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={eventFilter} onValueChange={setEventFilter}>
          <SelectTrigger className="w-52 text-sm"><SelectValue placeholder="All Events" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Events</SelectItem>
            {events.map(e => <SelectItem key={e.id} value={e.id}>{e.event_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44 text-sm"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {RSVP_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Bulk actions */}
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={selectedForSend.length === filtered.filter(g => g.phone).length && filtered.filter(g => g.phone).length > 0}
              onChange={e => setSelectedForSend(e.target.checked ? filtered.filter(g => g.phone).map(g => g.id) : [])}
            />
            Select all with phone ({filtered.filter(g => g.phone).length})
          </label>
          {selectedForSend.length > 0 && (
            <Button size="sm" className="gap-2 bg-green-600 hover:bg-green-700 text-white" onClick={() => setShowBulkSend(true)}>
              <Send className="h-4 w-4" /> Send WhatsApp ({selectedForSend.length})
            </Button>
          )}
        </div>
      )}

      {/* Guest Table */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <Users className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium">No guests found</p>
          <p className="text-xs text-muted-foreground mt-1">Add guests or import from CSV</p>
          <Button className="mt-4" onClick={openNew}>Add First Guest</Button>
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 text-left w-8"></th>
                  <th className="px-3 py-3 text-left">Guest</th>
                  <th className="px-3 py-3 text-left hidden sm:table-cell">Group / Side</th>
                  <th className="px-3 py-3 text-left hidden md:table-cell">Phone</th>
                  <th className="px-3 py-3 text-left">RSVP</th>
                  <th className="px-3 py-3 text-left hidden lg:table-cell">Meal</th>
                  <th className="px-3 py-3 text-left hidden lg:table-cell">+1s</th>
                  <th className="px-3 py-3 text-left hidden xl:table-cell">WA Sent</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map(guest => (
                  <tr key={guest.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-3 py-3">
                      {guest.phone && (
                        <input
                          type="checkbox"
                          checked={selectedForSend.includes(guest.id)}
                          onChange={e => setSelectedForSend(prev => e.target.checked ? [...prev, guest.id] : prev.filter(id => id !== guest.id))}
                        />
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium">{guest.guest_name}</p>
                      {guest.event_name && <p className="text-xs text-muted-foreground">{guest.event_name}</p>}
                    </td>
                    <td className="px-3 py-3 hidden sm:table-cell">
                      {guest.group_name && <p className="text-xs">{guest.group_name}</p>}
                      {guest.side && <p className="text-xs text-muted-foreground">{guest.side}</p>}
                    </td>
                    <td className="px-3 py-3 hidden md:table-cell">
                      {guest.phone ? <a href={`tel:${guest.phone}`} className="text-xs text-primary hover:underline">{guest.phone}</a> : <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                    <td className="px-3 py-3">
                      <Select value={guest.rsvp_status} onValueChange={v => handleUpdateRSVP(guest, v)}>
                        <SelectTrigger className={`h-7 text-xs border-0 px-2 py-0 font-medium rounded-full ${RSVP_COLORS[guest.rsvp_status] || ""}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {RSVP_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-3 py-3 hidden lg:table-cell text-xs text-muted-foreground">{guest.meal_preference}</td>
                    <td className="px-3 py-3 hidden lg:table-cell text-xs">{guest.plus_ones || 0}</td>
                    <td className="px-3 py-3 hidden xl:table-cell">
                      {guest.whatsapp_sent
                        ? <span className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Sent</span>
                        : <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => openEdit(guest)}>Edit</Button>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive" onClick={() => handleDelete(guest.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Guest Form Dialog */}
      <Dialog open={showGuestForm} onOpenChange={setShowGuestForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display">{editingGuest ? "Edit Guest" : "Add Guest"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Guest Name *</Label>
                <Input value={form.guest_name} onChange={e => setForm(f => ({ ...f, guest_name: e.target.value }))} required />
              </div>
              <div>
                <Label>Phone / WhatsApp</Label>
                <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91..." />
              </div>
              <div>
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <Label>Group / Family</Label>
                <Input value={form.group_name} onChange={e => setForm(f => ({ ...f, group_name: e.target.value }))} />
              </div>
              <div>
                <Label>Side</Label>
                <Select value={form.side} onValueChange={v => setForm(f => ({ ...f, side: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Bride's Side", "Groom's Side", "Both", "Other"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>RSVP Status</Label>
                <Select value={form.rsvp_status} onValueChange={v => setForm(f => ({ ...f, rsvp_status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{RSVP_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Meal Preference</Label>
                <Select value={form.meal_preference} onValueChange={v => setForm(f => ({ ...f, meal_preference: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Veg", "Non-Veg", "Jain", "No Preference"].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Plus Ones</Label>
                <Input type="number" min="0" value={form.plus_ones} onChange={e => setForm(f => ({ ...f, plus_ones: Number(e.target.value) }))} />
              </div>
              <div className="col-span-2 flex items-center justify-between rounded-lg border border-border p-3">
                <Label>Accommodation Required?</Label>
                <Switch checked={!!form.accommodation_required} onCheckedChange={v => setForm(f => ({ ...f, accommodation_required: v }))} />
              </div>
            </div>

            {/* Event selection */}
            <div className="relative">
              <Label>Event *</Label>
              <Input
                value={eventSearch}
                onChange={e => { setEventSearch(e.target.value); setShowEventDrop(true); }}
                onFocus={() => setShowEventDrop(true)}
                placeholder="Type to search events..."
              />
              {showEventDrop && eventSearch && (
                <div className="absolute z-50 w-full mt-1 rounded-lg border border-border bg-popover shadow-lg max-h-40 overflow-y-auto">
                  {events.filter(e => e.event_name?.toLowerCase().includes(eventSearch.toLowerCase())).slice(0, 8).map(e => (
                    <button key={e.id} type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-secondary"
                      onClick={() => { setForm(f => ({ ...f, event_id: e.id, event_name: e.event_name })); setEventSearch(e.event_name); setShowEventDrop(false); }}>
                      {e.event_name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Attending functions (if event selected) */}
            {form.event_id && functions.length > 0 && (
              <div>
                <Label className="mb-2 block">Attending Functions</Label>
                <div className="flex flex-wrap gap-2">
                  {functions.map(fn => (
                    <button key={fn.id} type="button"
                      onClick={() => setForm(f => ({
                        ...f,
                        attending_functions: f.attending_functions?.includes(fn.function_name)
                          ? f.attending_functions.filter(x => x !== fn.function_name)
                          : [...(f.attending_functions || []), fn.function_name]
                      }))}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${form.attending_functions?.includes(fn.function_name) ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"}`}>
                      {fn.function_name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowGuestForm(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : editingGuest ? "Update" : "Add Guest"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* WhatsApp Config Dialog */}
      <Dialog open={showWAConfig} onOpenChange={setShowWAConfig}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display">WhatsApp API Configuration</DialogTitle></DialogHeader>
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 mb-4">
            ⚠️ To use the official WhatsApp Business API (Meta), you need a Meta Business account, verified phone number, and an approved message template. Enter your credentials below.
          </div>
          <form onSubmit={handleSaveWAConfig} className="space-y-3">
            <div>
              <Label>API Provider</Label>
              <Select value={waForm.api_provider} onValueChange={v => setWaForm(f => ({ ...f, api_provider: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["Meta (Official)", "Twilio", "Gupshup", "Wati", "Other"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Phone Number ID (Meta)</Label>
              <Input value={waForm.phone_number_id} onChange={e => setWaForm(f => ({ ...f, phone_number_id: e.target.value }))} placeholder="From Meta Business Manager" />
            </div>
            <div>
              <Label>Access Token / API Key</Label>
              <Input type="password" value={waForm.access_token} onChange={e => setWaForm(f => ({ ...f, access_token: e.target.value }))} placeholder="Bearer token or API Key" />
            </div>
            <div>
              <Label>From WhatsApp Number</Label>
              <Input value={waForm.from_number} onChange={e => setWaForm(f => ({ ...f, from_number: e.target.value }))} placeholder="+91XXXXXXXXXX" />
            </div>
            <div>
              <Label>Default Template Name (optional)</Label>
              <Input value={waForm.template_name} onChange={e => setWaForm(f => ({ ...f, template_name: e.target.value }))} placeholder="invitation_template" />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <Label>Activate WhatsApp Integration</Label>
                <p className="text-xs text-muted-foreground">Enable bulk sending from RSVP page</p>
              </div>
              <Switch checked={!!waForm.is_active} onCheckedChange={v => setWaForm(f => ({ ...f, is_active: v }))} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowWAConfig(false)}>Cancel</Button>
              <Button type="submit">Save Configuration</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Send Dialog */}
      <Dialog open={showBulkSend} onOpenChange={setShowBulkSend}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Bulk WhatsApp Message</DialogTitle></DialogHeader>
          {!waConfig?.is_active && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700 mb-2">
              WhatsApp integration is not active. Please configure it first via WhatsApp Setup.
            </div>
          )}
          <div className="space-y-3">
            <div>
              <Label>Message Template</Label>
              <p className="text-xs text-muted-foreground mb-1">Use {"{name}"} to personalize with guest name.</p>
              <Textarea value={bulkMessage} onChange={e => setBulkMessage(e.target.value)} rows={4} />
            </div>
            <p className="text-sm text-muted-foreground">Will send to <strong>{selectedForSend.length}</strong> guest(s).</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowBulkSend(false)}>Cancel</Button>
              <Button
                className="bg-green-600 hover:bg-green-700 text-white gap-2"
                disabled={sendingWA || !waConfig?.is_active}
                onClick={handleBulkSend}
              >
                <Send className="h-4 w-4" />
                {sendingWA ? "Sending..." : "Send Now"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}