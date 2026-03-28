import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Star, Phone, Mail, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import CurrencyDisplay from "../components/CurrencyDisplay";
import VendorFormDialog from "../components/vendors/VendorFormDialog";

export default function VendorDetail() {
  const { id } = useParams();
  const [vendor, setVendor] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [ratingForm, setRatingForm] = useState({ quality_rating: 4, punctuality_rating: 4, professionalism_rating: 4, overall_rating: 4, review: "" });

  const load = async () => {
    const [v, r, e] = await Promise.all([
      base44.entities.Vendor.filter({ id }),
      base44.entities.VendorRating.filter({ vendor_id: id }),
      base44.entities.Expense.filter({ vendor_id: id }),
    ]);
    if (v.length > 0) setVendor(v[0]);
    setRatings(r);
    setExpenses(e);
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
    const avgRating = [...ratings, ratingForm].reduce((s, r) => s + r.overall_rating, 0) / (ratings.length + 1);
    await base44.entities.Vendor.update(id, { avg_rating: Math.round(avgRating * 10) / 10, events_worked: (vendor.events_worked || 0) + 1 });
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

  const totalPaid = expenses.filter(e => e.payment_status === "Paid").reduce((s, e) => s + (e.amount || 0), 0);

  return (
    <div className="space-y-6">
      <Link to="/vendors" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Vendors</Link>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">{vendor.vendor_name}</h1>
          <p className="text-sm text-muted-foreground">{vendor.category} • {vendor.price_range}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowEdit(true)}>Edit</Button>
          <Button onClick={() => setShowRating(true)} className="gap-1"><Star className="h-4 w-4" /> Add Rating</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-lg bg-card border border-border p-4">
          <p className="text-xs text-muted-foreground">Rating</p>
          <div className="flex items-center gap-1 mt-1">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="text-lg font-bold">{vendor.avg_rating || "-"}</span>
            <span className="text-xs text-muted-foreground">({ratings.length} reviews)</span>
          </div>
        </div>
        <div className="rounded-lg bg-card border border-border p-4">
          <p className="text-xs text-muted-foreground">Events Worked</p>
          <p className="text-lg font-bold mt-1">{vendor.events_worked || 0}</p>
        </div>
        <div className="rounded-lg bg-card border border-border p-4">
          <p className="text-xs text-muted-foreground">Total Paid</p>
          <p className="text-lg font-bold mt-1"><CurrencyDisplay amount={totalPaid} /></p>
        </div>
        <div className="rounded-lg bg-card border border-border p-4">
          <p className="text-xs text-muted-foreground">Contact</p>
          <p className="text-sm font-medium mt-1">{vendor.contact_person || "-"}</p>
          <p className="text-xs text-muted-foreground">{vendor.phone}</p>
        </div>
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
                <div className="flex items-center gap-4 text-xs">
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
                <Label className="capitalize">{field.replace("_", " ").replace("_", " ")} (1-5)</Label>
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