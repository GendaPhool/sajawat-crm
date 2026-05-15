import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { Receipt, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import CurrencyDisplay from "../components/CurrencyDisplay";
import { subMonths, isAfter, isBefore, startOfMonth, endOfMonth } from "date-fns";

const CATEGORIES = ["Decor", "Venue", "Catering", "Photography", "Travel", "Artists", "Logistics", "Tenthouse", "Labour", "Flowers", "Props", "Services", "Food", "Miscellaneous"];

export default function Expenses() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState([]);
  const [events, setEvents] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState("all");
  const [vendorFilter, setVendorFilter] = useState("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const [user, setUser] = useState(null);
  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  const handleDeleteExpense = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this expense?")) return;
    await base44.entities.Expense.delete(id);
    const [newExpenses] = await Promise.all([base44.entities.Expense.list("-created_date", 500)]);
    setExpenses(newExpenses);
  };

  useEffect(() => {
    Promise.all([
      base44.entities.Expense.list("-created_date", 500),
      base44.entities.Event.list("-created_date", 200),
      base44.entities.Vendor.list("-created_date", 200),
    ]).then(([e, ev, v]) => {
      setExpenses(e);
      setEvents(ev);
      setVendors(v);
      setLoading(false);
    });
  }, []);

  const eventMap = {};
  events.forEach(e => { eventMap[e.id] = e; });

  const now = new Date();
  const periodStart = {
    "this_month": startOfMonth(now),
    "prev_month": startOfMonth(subMonths(now, 1)),
    "3_months": subMonths(now, 3),
    "custom": customFrom ? new Date(customFrom) : null,
  };
  const periodEnd = {
    "prev_month": endOfMonth(subMonths(now, 1)),
    "custom": customTo ? new Date(customTo) : now,
  };

  const filtered = expenses.filter(e => {
    const matchSearch = !search || e.vendor_name?.toLowerCase().includes(search.toLowerCase()) || eventMap[e.event_id]?.event_name?.toLowerCase().includes(search.toLowerCase());
    const matchCategory = categoryFilter === "all" || e.expense_category === categoryFilter;
    const matchMethod = paymentMethodFilter === "all" || e.payment_method === paymentMethodFilter;
    const matchVendor = vendorFilter === "all" || e.vendor_name === vendorFilter;
    let matchPeriod = true;
    if (periodFilter !== "all") {
      const d = new Date(e.expense_date || e.created_date);
      const start = periodStart[periodFilter];
      const end = periodEnd[periodFilter];
      if (start) matchPeriod = isAfter(d, start) || d.getTime() === start.getTime();
      if (end && matchPeriod) matchPeriod = isBefore(d, end) || d.getTime() === end.getTime();
    }
    return matchSearch && matchCategory && matchMethod && matchVendor && matchPeriod;
  });

  const total = filtered.reduce((s, e) => s + (e.amount || 0), 0);
  const totalPaid = filtered.filter(e => e.payment_status === "Paid").reduce((s, e) => s + (e.amount || 0), 0);
  const totalPending = total - totalPaid;

  const uniqueVendors = [...new Set(expenses.map(e => e.vendor_name).filter(Boolean))];

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight font-display">Expenses</h1>
        <p className="text-sm text-muted-foreground mt-1">{filtered.length} expenses</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl bg-card border border-border p-4">
          <p className="text-xs text-muted-foreground">Total</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={total} /></p>
        </div>
        <div className="rounded-xl bg-green-50 border border-green-100 p-4">
          <p className="text-xs text-green-600">Paid</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={totalPaid} /></p>
        </div>
        <div className="rounded-xl bg-amber-50 border border-amber-100 p-4">
          <p className="text-xs text-amber-600">Pending</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={totalPending} /></p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by vendor or event..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Period chips */}
          {[["all", "All Time"], ["this_month", "This Month"], ["prev_month", "Last Month"], ["3_months", "Last 3 Months"], ["custom", "Custom"]].map(([v, l]) => (
            <button key={v} onClick={() => setPeriodFilter(v)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${periodFilter === v ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>{l}</button>
          ))}
        </div>
        {periodFilter === "custom" && (
          <div className="flex gap-2 items-center">
            <Input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} className="w-40" />
            <span className="text-muted-foreground text-sm">to</span>
            <Input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} className="w-40" />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-8 text-xs w-auto min-w-[140px]"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={vendorFilter} onValueChange={setVendorFilter}>
            <SelectTrigger className="h-8 text-xs w-auto min-w-[140px]"><SelectValue placeholder="Vendor" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Vendors</SelectItem>
              {uniqueVendors.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={paymentMethodFilter} onValueChange={setPaymentMethodFilter}>
            <SelectTrigger className="h-8 text-xs w-auto min-w-[150px]"><SelectValue placeholder="Payment Method" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Methods</SelectItem>
              {["Cash", "UPI", "Card", "Bank Transfer", "Direct from Client"].map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Receipt} title="No expenses found" description="Expenses are added from event detail pages" />
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-secondary/30">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Event</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Category</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Vendor</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Amount</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Method</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Date</th>
                  {user?.role === "admin" && <th className="text-right py-3 px-4"></th>}
                  </tr>
                  </thead>
                  <tbody>
                  {filtered.map(exp => (
                  <tr
                    key={exp.id}
                    className="border-b last:border-0 hover:bg-secondary/20 cursor-pointer transition-colors"
                    onClick={() => exp.event_id && navigate(`/events/${exp.event_id}`)}
                  >
                    <td className="py-3 px-4 font-medium text-primary hover:underline">{eventMap[exp.event_id]?.event_name || "Unknown"}</td>
                    <td className="py-3 px-4">{exp.expense_category}</td>
                    <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{exp.vendor_name || "-"}</td>
                    <td className="py-3 px-4 text-right font-semibold"><CurrencyDisplay amount={exp.amount} /></td>
                    <td className="py-3 px-4"><StatusBadge status={exp.payment_status} /></td>
                    <td className="py-3 px-4 hidden lg:table-cell text-muted-foreground">{exp.payment_method || "-"}</td>
                    <td className="py-3 px-4 hidden lg:table-cell text-muted-foreground">{exp.expense_date || "-"}</td>
                    {user?.role === "admin" && (
                      <td className="py-3 px-4 text-right">
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-60 hover:opacity-100" onClick={(e) => handleDeleteExpense(exp.id, e)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    )}
                  </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}