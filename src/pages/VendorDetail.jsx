import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Star, Phone, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CurrencyDisplay from "../components/CurrencyDisplay";
import StatusBadge from "../components/StatusBadge";
import VendorFormDialog from "../components/vendors/VendorFormDialog";
import { format, subMonths, isAfter } from "date-fns";

const DATE_FILTERS = ["All Time", "This Month", "Last 3 Months", "Last 6 Months", "This Year"];

export default function VendorDetail() {
  const { id } = useParams();
  const [vendor, setVendor] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [dateFilter, setDateFilter] = useState("All Time");
  const [ratingForm, setRatingForm] = useState({ quality_rating: 4, punctuality_rating: 4, professionalism_rating: 4, overall_rating: 4, review: "" });

  const load = async () => {
    const [v, r, e, ev] = await Promise.all([
      base44.entities.Vendor.filter({ id }),
      base44.entities.VendorRating.filter({ vendor_id: id }),
      base44.entities.Expense.filter({ vendor_id: id }),
      base44.entities.Event.list("-created_date", 200),
    ]);
    if (v.length > 0) setVendor(v[0]);
    setRatings(r);
    setExpenses(e);
    setEvents(ev);
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  const handleSaveVendor = async (data) => {
    await base44.entities.Vendor.update(id, data);
    setShowEdit(false);
    load();
  };

  const handleAddRating = async (e) => {
    e.preventDefault();
    await base44.entities.VendorRating.create({ ...ratingForm, vendor_id: id });
    const all = [...ratings, ratingForm];
    const avg = all.reduce((s, r) => s + r.overall_rating, 0) / all.length;
    await base44.entities.Vendor.update(id, { avg_rating: Math.round(avg * 10) / 10, events_worked: (vendor.events_worked || 0) + 1 });
    setShowRating(false);
    setRatingForm({ quality_rating: 4, punctuality_rating: 4, professionalism_rating: 4, overall_rating: 4, review: "" });
    load();
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  }

  if (!vendor) {
    return <div className="text-center py-16"><p className="text-lg font-semibold">Vendor not found</p><Link to="/vendors" className="text-primary text-sm hover:underline">Back to Vendors</Link></div>;
  }

  const getFilteredExpenses = () => {
    const now = new Date();
    return expenses.filter(ex => {
      if (dateFilter === "All Time") return true;
      const d = new Date(ex.created_date);
      if (dateFilter === "This Month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      if (dateFilter === "Last 3 Months") return isAfter(d, subMonths(now, 3));
      if (dateFilter === "Last 6 Months") return isAfter(d, subMonths(now, 6));
      if (dateFilter === "This Year") return d.getFullYear() === now.getFullYear();
      return true;
    });
  };

  const filteredExpenses = getFilteredExpenses();
  const totalPaid = filteredExpenses.filter(e => e.payment_status === "Paid").reduce((s, e) => s + (e.amount || 0), 0);
  const totalAmount = filteredExpenses.reduce((s, e) => s + (e.amount || 0), 0);

  // Group expenses by event
  const byEvent = {};
  filteredExpenses.forEach(ex => {
    const eventName = events.find(e => e.id === ex.event_id)?.event_name || "Unknown Event";
    if (!byEvent[eventName]) byEvent[eventName] = [];
    byEvent[eventName].push(ex);
  });

  return (
    <div className="space-y-6">
      <Link to="/vendors" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Vendors</Link>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">{vendor.vendor_name}</h1>
          <p className="text-sm text-muted-foreground">{vendor.category} · {vendor.city} · {vendor.price_range}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {vendor.phone && (
            <a href={`tel:${vendor.phone}`}><Button variant="outline" size="sm" className="gap-1.5"><Phone className="h-3.5 w-3.5" /> Call</Button></a>
          )}
          {vendor.email && (
            <a href={`mailto:${vendor.email}`}><Button variant="outline" size="sm" className="gap-1.5"><Mail className="h-3.5 w-3.5" /> Email</Button></a>
          )}
          <Button variant="outline" onClick={() => setShowEdit(true)}>Edit</Button>
          <Button onClick={() => setShowRating(true)} className="gap-1"><Star className="h-4 w-4" /> Rate</Button>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-lg bg-card border border-border p-4">
          <p className="text-xs text-muted-foreground">Rating</p>
          <div className="flex items-center gap-1 mt-1">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="text-lg font-bold">{vendor.avg_rating || "-"}</span>
            <span className="text-xs text-muted-foreground">({ratings.length})</span>
          </div>
        </div>
        <div className="rounded-lg bg-card border border-border p-4">
          <p className="text-xs text-muted-foreground">Events Worked</p>
          <p className="text-lg font-bold mt-1">{vendor.events_worked || 0}</p>
        </div>
        <div className="rounded-lg bg-card border border-border p-4">
          <p className="text-xs text-muted-foreground">Total Paid (filtered)</p>
          <p className="text-lg font-bold mt-1 text-green-600"><CurrencyDisplay amount={totalPaid} /></p>
        </div>
        <div className="rounded-lg bg-card border border-border p-4">
          <p className="text-xs text-muted-foreground">Total Billed</p>
          <p className="text-lg font-bold mt-1"><CurrencyDisplay amount={totalAmount} /></p>
        </div>
      </div>

      {/* Contact Info */}
      <div className="rounded-xl bg-card border border-border p-5 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        {vendor.contact_person && <div><p className="text-xs text-muted-foreground">Primary Contact</p><p className="font-medium">{vendor.contact_person}</p><p className="text-xs">{vendor.phone}</p></div>}
        {vendor.second_contact_name && <div><p className="text-xs text-muted-foreground">Second Contact</p><p className="font-medium">{vendor.second_contact_name}</p><p className="text-xs">{vendor.second_contact_phone}</p></div>}
        {vendor.gst_number && <div><p className="text-xs text-muted-foreground">GST</p><p className="font-mono text-xs">{vendor.gst_number}</p></div>}
        {vendor.ifsc_code && <div><p className="text-xs text-muted-foreground">Bank / IFSC</p><p className="text-xs">{vendor.bank_account_name}</p><p className="font-mono text-xs">{vendor.ifsc_code}</p></div>}
      </div>

      {/* Expenses by Event */}
      <div className="rounded-xl bg-card border border-border overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-border flex-wrap gap-3">
          <h3 className="text-sm font-semibold">Expenses by Event</h3>
          <div className="flex flex-wrap gap-1.5">
            {DATE_FILTERS.map(f => (
              <button
                key={f}
                onClick={() => setDateFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${dateFilter === f ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-secondary"}`}
              >{f}</button>
            ))}
          </div>
        </div>
        {Object.keys(byEvent).length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No expenses in this period</p>
        ) : (
          <div className="divide-y divide-border">
            {Object.entries(byEvent).map(([eventName, exps]) => {
              const evTotal = exps.reduce((s, e) => s + (e.amount || 0), 0);
              return (
                <div key={eventName} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold">{eventName}</p>
                    <p className="text-sm font-bold"><CurrencyDisplay amount={evTotal} /></p>
                  </div>
                  <div className="space-y-1">
                    {exps.map(ex => (
                      <div key={ex.id} className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{ex.expense_category} {ex.expense_date ? `• ${ex.expense_date}` : ""}</span>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={ex.payment_status} />
                          <CurrencyDisplay amount={ex.amount} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Ratings */}
      <div className="rounded-xl bg-card border border-border p-5">
        <h3 className="text-sm font-semibold mb-4">Performance Reviews ({ratings.length})</h3>
        {ratings.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No reviews yet</p>
        ) : (
          <div className="space-y-3">
            {ratings.map(r => (
              <div key={r.id} className="rounded-lg bg-secondary/30 p-3">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span>Quality: <strong>{r.quality_rating}/5</strong></span>
                  <span>Punctuality: <strong>{r.punctuality_rating}/5</strong></span>
                  <span>Professional: <strong>{r.professionalism_rating}/5</strong></span>
                  <span className="flex items-center gap-1"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /> <strong>{r.overall_rating}/5</strong></span>
                </div>
                {r.review && <p className="text-sm mt-2">{r.review}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      <VendorFormDialog open={showEdit} onOpenChange={setShowEdit} vendor={vendor} onSave={handleSaveVendor} />

      <Dialog open={showRating} onOpenChange={setShowRating}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Rate Vendor</DialogTitle></DialogHeader>
          <form onSubmit={handleAddRating} className="space-y-3">
            {["quality_rating", "punctuality_rating", "professionalism_rating", "overall_rating"].map(field => (
              <div key={field}>
                <Label className="capitalize">{field.replace(/_rating/g, "").replace(/_/g, " ")} (1–5)</Label>
                <Input type="number" min={1} max={5} value={ratingForm[field]} onChange={e => setRatingForm(f => ({ ...f, [field]: Number(e.target.value) }))} />
              </div>
            ))}
            <div><Label>Review</Label><Textarea value={ratingForm.review} onChange={e => setRatingForm(f => ({ ...f, review: e.target.value }))} rows={3} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowRating(false)}>Cancel</Button>
              <Button type="submit">Submit</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}