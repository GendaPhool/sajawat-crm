import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Search, Phone, Mail, Building2, MapPin, User, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "react-router-dom";
import CustomerFormDialog from "../components/customers/CustomerFormDialog";
import CustomerDetailPanel from "../components/customers/CustomerDetailPanel";

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [events, setEvents] = useState([]);
  const [leads, setLeads] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const load = async () => {
    const [cData, eData, lData, qData] = await Promise.all([
      base44.entities.Customer.list("-created_date", 300).catch(() => []),
      base44.entities.Event.list("-created_date", 300).catch(() => []),
      base44.entities.Lead.list("-created_date", 300).catch(() => []),
      base44.entities.Quotation.list("-created_date", 300).catch(() => []),
    ]);
    setCustomers(cData);
    setEvents(eData);
    setLeads(lData);
    setQuotations(qData);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (data) => {
    if (editingCustomer) {
      await base44.entities.Customer.update(editingCustomer.id, data);
    } else {
      await base44.entities.Customer.create(data);
    }
    setShowForm(false);
    setEditingCustomer(null);
    load();
  };

  const cities = [...new Set(customers.map(c => c.city).filter(Boolean))].sort();

  const filtered = customers.filter(c => {
    const s = search.toLowerCase();
    const matchSearch = !s ||
      c.client_name?.toLowerCase().includes(s) ||
      c.phone?.toLowerCase().includes(s) ||
      c.company_name?.toLowerCase().includes(s);
    const matchCity = cityFilter === "all" || c.city === cityFilter;
    return matchSearch && matchCity;
  });

  const getCustomerStats = (customer) => {
    const customerEvents = events.filter(e =>
      e.client_phone === customer.phone || e.lead_id === customer.lead_id
    );
    const customerQuotes = quotations.filter(q =>
      customerEvents.some(e => e.id === q.event_id)
    );
    const totalRevenue = customerEvents.reduce((sum, e) => sum + (e.total_event_value || 0), 0);
    const totalReceived = customerEvents.reduce((sum, e) => sum + (e.amount_received || 0), 0);
    const outstanding = totalRevenue - totalReceived;
    return { events: customerEvents.length, quotes: customerQuotes.length, totalRevenue, outstanding };
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Customers</h1>
          <p className="text-sm text-muted-foreground mt-1">Centralized client database across all leads, events & quotations</p>
        </div>
        <Button onClick={() => { setEditingCustomer(null); setShowForm(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Add Customer
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Customers", value: customers.length },
          { label: "Cities", value: cities.length },
          { label: "Total Events", value: events.length },
          { label: "Total Revenue", value: `₹${(events.reduce((s, e) => s + (e.total_event_value || 0), 0) / 100000).toFixed(1)}L` },
        ].map(s => (
          <div key={s.label} className="rounded-xl bg-card border border-border p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name, phone, company..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={cityFilter} onValueChange={setCityFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Cities" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Cities</SelectItem>
            {cities.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <User className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium">No customers found</p>
          <Button className="mt-4" onClick={() => setShowForm(true)}>Add First Customer</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(customer => {
            const stats = getCustomerStats(customer);
            return (
              <div
                key={customer.id}
                className="rounded-xl bg-card border border-border p-5 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedCustomer(customer)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">{customer.client_name?.[0]?.toUpperCase()}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{customer.client_name}</p>
                      {customer.company_name && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Building2 className="h-3 w-3" />{customer.company_name}
                        </p>
                      )}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); setEditingCustomer(customer); setShowForm(true); }}>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="space-y-1 mb-4">
                  {customer.phone && (
                    <a href={`tel:${customer.phone}`} onClick={e => e.stopPropagation()} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
                      <Phone className="h-3 w-3" />{customer.phone}
                    </a>
                  )}
                  {customer.email && (
                    <a href={`mailto:${customer.email}`} onClick={e => e.stopPropagation()} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
                      <Mail className="h-3 w-3" />{customer.email}
                    </a>
                  )}
                  {customer.city && (
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" />{customer.city}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border">
                  <div className="text-center">
                    <p className="text-lg font-bold text-primary">{stats.events}</p>
                    <p className="text-[10px] text-muted-foreground">Events</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-blue-600">{stats.quotes}</p>
                    <p className="text-[10px] text-muted-foreground">Quotes</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-green-600">₹{(stats.totalRevenue / 100000).toFixed(1)}L</p>
                    <p className="text-[10px] text-muted-foreground">Revenue</p>
                  </div>
                </div>

                {stats.outstanding > 0 && (
                  <div className="mt-2 text-xs text-red-600 bg-red-50 rounded-md px-2 py-1 text-center">
                    Outstanding: ₹{stats.outstanding.toLocaleString("en-IN")}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <CustomerFormDialog
        open={showForm}
        onOpenChange={setShowForm}
        customer={editingCustomer}
        onSave={handleSave}
      />

      {selectedCustomer && (
        <CustomerDetailPanel
          customer={selectedCustomer}
          events={events}
          leads={leads}
          quotations={quotations}
          onClose={() => setSelectedCustomer(null)}
          onEdit={() => { setEditingCustomer(selectedCustomer); setShowForm(true); setSelectedCustomer(null); }}
        />
      )}
    </div>
  );
}