import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StatusBadge from "../components/StatusBadge";
import CurrencyDisplay from "../components/CurrencyDisplay";
import ProfitDashboard from "../components/finance/ProfitDashboard";

export default function Finance() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.Event.list("-created_date", 200),
      base44.entities.Expense.list("-created_date", 1000),
    ]).then(([e, ex]) => {
      setEvents(e);
      setExpenses(ex);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  }

  const eventExpenses = {};
  expenses.forEach(ex => {
    if (!eventExpenses[ex.event_id]) eventExpenses[ex.event_id] = [];
    eventExpenses[ex.event_id].push(ex);
  });

  const rowClass = "border-b last:border-0 hover:bg-secondary/20 cursor-pointer transition-colors";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight font-display">Finance</h1>
        <p className="text-sm text-muted-foreground mt-1">Financial overview across all events</p>
      </div>

      <Tabs defaultValue="collections" className="space-y-4">
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="collections">Pending Collections</TabsTrigger>
          <TabsTrigger value="expense-entry">Expense Entry</TabsTrigger>
          <TabsTrigger value="accounting">Accounting</TabsTrigger>
          <TabsTrigger value="profit">Profit Dashboard</TabsTrigger>
        </TabsList>

        <TabsContent value="collections">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-secondary/30">
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Event</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Client</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Total Value</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Received</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Pending</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Sales Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {events.filter(e => e.payment_status !== "Fully Paid").map(e => (
                    <tr key={e.id} className={rowClass} onClick={() => navigate(`/events/${e.id}`)}>
                      <td className="py-3 px-4 font-medium text-primary">{e.event_name}</td>
                      <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{e.client_name}</td>
                      <td className="py-3 px-4 text-right"><CurrencyDisplay amount={e.total_event_value} /></td>
                      <td className="py-3 px-4 text-right text-green-600"><CurrencyDisplay amount={e.amount_received} /></td>
                      <td className="py-3 px-4 text-right font-semibold text-red-500"><CurrencyDisplay amount={(e.total_event_value || 0) - (e.amount_received || 0)} /></td>
                      <td className="py-3 px-4"><StatusBadge status={e.payment_status || "Deposit Pending"} /></td>
                      <td className="py-3 px-4 hidden lg:table-cell text-muted-foreground">{e.sales_owner || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="expense-entry">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-secondary/30">
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Event</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Manager</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Est. Cost</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Expenses Entered</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Remaining</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map(e => {
                    const entered = (eventExpenses[e.id] || []).reduce((s, ex) => s + (ex.amount || 0), 0);
                    const remaining = (e.estimated_cost || 0) - entered;
                    return (
                      <tr key={e.id} className={rowClass} onClick={() => navigate(`/events/${e.id}`)}>
                        <td className="py-3 px-4 font-medium text-primary">{e.event_name}</td>
                        <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{e.event_manager || "-"}</td>
                        <td className="py-3 px-4 text-right"><CurrencyDisplay amount={e.estimated_cost} /></td>
                        <td className="py-3 px-4 text-right"><CurrencyDisplay amount={entered} /></td>
                        <td className="py-3 px-4 text-right font-semibold"><CurrencyDisplay amount={remaining > 0 ? remaining : 0} /></td>
                        <td className="py-3 px-4"><StatusBadge status={e.expense_entry_status || "No Expenses Entered"} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="accounting">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-secondary/30">
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Event</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Client</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Revenue</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Expenses</th>
                    <th className="text-right py-3 px-4 font-medium text-muted-foreground">Pending Vendor</th>
                    <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map(e => {
                    const evExpenses = eventExpenses[e.id] || [];
                    const totalExp = evExpenses.reduce((s, ex) => s + (ex.amount || 0), 0);
                    const pendingVendor = evExpenses.filter(ex => ex.payment_status !== "Paid").reduce((s, ex) => s + (ex.amount || 0), 0);
                    return (
                      <tr key={e.id} className={rowClass} onClick={() => navigate(`/events/${e.id}`)}>
                        <td className="py-3 px-4 font-medium text-primary">{e.event_name}</td>
                        <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{e.client_name}</td>
                        <td className="py-3 px-4 text-right text-green-600"><CurrencyDisplay amount={e.amount_received} /></td>
                        <td className="py-3 px-4 text-right"><CurrencyDisplay amount={totalExp} /></td>
                        <td className="py-3 px-4 text-right text-amber-600"><CurrencyDisplay amount={pendingVendor} /></td>
                        <td className="py-3 px-4"><StatusBadge status={e.accounting_status || "Reconciliation Pending"} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="profit">
          <ProfitDashboard events={events} eventExpenses={eventExpenses} />
        </TabsContent>
      </Tabs>
    </div>
  );
}