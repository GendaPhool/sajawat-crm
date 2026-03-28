import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import CurrencyDisplay from "../CurrencyDisplay";

export default function EventFinanceSummary({ event, eventId }) {
  const [expenses, setExpenses] = useState([]);

  useEffect(() => {
    base44.entities.Expense.filter({ event_id: eventId }).then(setExpenses);
  }, [eventId]);

  const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const estimatedProfit = (event.total_event_value || 0) - (event.estimated_cost || 0);
  const actualProfit = (event.amount_received || 0) - totalExpenses;
  const profitMargin = event.total_event_value ? ((actualProfit / event.total_event_value) * 100).toFixed(1) : 0;
  const pendingCollection = (event.total_event_value || 0) - (event.amount_received || 0);

  return (
    <div className="rounded-xl bg-gradient-to-r from-primary/5 via-card to-accent/5 border border-border p-5">
      <h3 className="text-sm font-semibold mb-4">Financial Overview</h3>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div>
          <p className="text-xs text-muted-foreground">Amount Received</p>
          <p className="text-lg font-bold text-green-600"><CurrencyDisplay amount={event.amount_received} /></p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Pending Collection</p>
          <p className="text-lg font-bold text-red-500"><CurrencyDisplay amount={pendingCollection} /></p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Total Expenses</p>
          <p className="text-lg font-bold text-amber-600"><CurrencyDisplay amount={totalExpenses} /></p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Est. Profit</p>
          <p className="text-lg font-bold text-primary"><CurrencyDisplay amount={estimatedProfit} /></p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Actual Profit</p>
          <p className="text-lg font-bold">
            <CurrencyDisplay amount={actualProfit} />
            <span className="text-xs font-normal text-muted-foreground ml-1">({profitMargin}%)</span>
          </p>
        </div>
      </div>
    </div>
  );
}