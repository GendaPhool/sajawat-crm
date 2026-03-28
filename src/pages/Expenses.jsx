import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Receipt, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import CurrencyDisplay from "../components/CurrencyDisplay";

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    Promise.all([
      base44.entities.Expense.list("-created_date", 500),
      base44.entities.Event.list("-created_date", 200),
    ]).then(([e, ev]) => {
      setExpenses(e);
      setEvents(ev);
      setLoading(false);
    });
  }, []);

  const eventMap = {};
  events.forEach(e => { eventMap[e.id] = e.event_name; });

  const filtered = expenses.filter(e => {
    const matchSearch = !search || e.vendor_name?.toLowerCase().includes(search.toLowerCase()) || eventMap[e.event_id]?.toLowerCase().includes(search.toLowerCase());
    const matchCategory = categoryFilter === "all" || e.expense_category === categoryFilter;
    return matchSearch && matchCategory;
  });

  const total = filtered.reduce((s, e) => s + (e.amount || 0), 0);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight font-display">Expenses</h1>
        <p className="text-sm text-muted-foreground mt-1">{expenses.length} expenses • Total: <CurrencyDisplay amount={total} /></p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by vendor or event..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-48"><SelectValue placeholder="All Categories" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {["Decor", "Venue", "Catering", "Photography", "Travel", "Artists", "Logistics", "Miscellaneous"].map(c => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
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
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Payment</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Method</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(exp => (
                  <tr key={exp.id} className="border-b last:border-0 hover:bg-secondary/20">
                    <td className="py-3 px-4 font-medium">{eventMap[exp.event_id] || "Unknown"}</td>
                    <td className="py-3 px-4">{exp.expense_category}</td>
                    <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{exp.vendor_name || "-"}</td>
                    <td className="py-3 px-4 text-right font-semibold"><CurrencyDisplay amount={exp.amount} /></td>
                    <td className="py-3 px-4"><StatusBadge status={exp.payment_status} /></td>
                    <td className="py-3 px-4 hidden lg:table-cell text-muted-foreground">{exp.payment_method || "-"}</td>
                    <td className="py-3 px-4 hidden lg:table-cell text-muted-foreground">{exp.expense_date || "-"}</td>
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