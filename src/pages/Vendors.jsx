import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Plus, Store, Search, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import EmptyState from "../components/EmptyState";
import VendorFormDialog from "../components/vendors/VendorFormDialog";

const CATEGORY_LIST = ["Decor", "Venue", "Catering", "Photography", "Videography", "Travel", "Artists", "Logistics", "Florist", "Lighting", "Sound", "Makeup", "Other"];

export default function Vendors() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);

  const loadVendors = async () => {
    const data = await base44.entities.Vendor.list("-created_date", 200);
    setVendors(data);
    setLoading(false);
  };
  useEffect(() => { loadVendors(); }, []);

  const countFor = (cat) => cat === "All" ? vendors.length : vendors.filter(v => v.category === cat).length;

  const filtered = vendors.filter(v => {
    const matchSearch = !search || v.vendor_name?.toLowerCase().includes(search.toLowerCase()) || v.city?.toLowerCase().includes(search.toLowerCase());
    const matchCategory = categoryFilter === "All" || v.category === categoryFilter;
    return matchSearch && matchCategory;
  });

  const [user, setUser] = useState(null);
  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  const handleSave = async (data) => {
    if (editingVendor) {
      await base44.entities.Vendor.update(editingVendor.id, data);
    } else {
      await base44.entities.Vendor.create(data);
    }
    setShowForm(false);
    setEditingVendor(null);
    loadVendors();
  };

  const handleDelete = async (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm("Delete this vendor? This cannot be undone.")) return;
    await base44.entities.Vendor.delete(id);
    loadVendors();
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Vendors</h1>
          <p className="text-sm text-muted-foreground mt-1">{vendors.length} registered vendors</p>
        </div>
        <Button onClick={() => { setEditingVendor(null); setShowForm(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Add Vendor
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search vendors..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
      </div>

      {/* Category filter pills with counts */}
      <div className="flex flex-wrap gap-2">
        {["All", ...CATEGORY_LIST].map(cat => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${categoryFilter === cat ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}
          >
            {cat} <span className="ml-1 opacity-70">({countFor(cat)})</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Store} title="No vendors found" description="Add your first vendor" action={<Button onClick={() => setShowForm(true)}>Add Vendor</Button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(vendor => (
            <div key={vendor.id} className="relative group rounded-xl bg-card border border-border p-5 hover:shadow-lg transition-all hover:border-primary/30">
              <Link to={`/vendors/${vendor.id}`} className="block">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{vendor.vendor_name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{vendor.category} • {vendor.city}</p>
                  </div>
                  <span className="text-xs bg-secondary px-2 py-0.5 rounded-full">{vendor.price_range}</span>
                </div>
                <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-medium text-foreground">{vendor.avg_rating || "-"}</span>
                  </div>
                  <span>{vendor.events_worked || 0} events</span>
                  {vendor.contact_person && <span>{vendor.contact_person}</span>}
                </div>
                {vendor.phone && <p className="text-xs text-muted-foreground mt-2">📞 {vendor.phone}</p>}
              </Link>
              {user?.role === "admin" && (
                <button
                  onClick={(e) => handleDelete(vendor.id, e)}
                  className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 h-7 w-7 rounded-full bg-destructive/10 hover:bg-destructive/20 flex items-center justify-center transition-all"
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <VendorFormDialog open={showForm} onOpenChange={setShowForm} vendor={editingVendor} onSave={handleSave} />
    </div>
  );
}