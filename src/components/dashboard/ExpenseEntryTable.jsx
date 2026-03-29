import { Link } from "react-router-dom";
import CurrencyDisplay from "../CurrencyDisplay";
import StatusBadge from "../StatusBadge";

export default function ExpenseEntryTable({ events, eventExpenses }) {
  const pending = events.filter(e =>
    e.event_status !== "Lost" &&
    (e.expense_entry_status === "No Expenses Entered" || e.expense_entry_status === "Partially Entered" || !e.expense_entry_status)
  );

  if (pending.length === 0) {
    return <div className="text-center py-10 text-sm text-muted-foreground">✅ All events have expenses entered.</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-secondary/30">
            <th className="text-left py-3 px-4 font-medium text-muted-foreground">Event</th>
            <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Manager</th>
            <th className="text-right py-3 px-4 font-medium text-muted-foreground">Est. Budget</th>
            <th className="text-right py-3 px-4 font-medium text-muted-foreground">Entered</th>
            <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
          </tr>
        </thead>
        <tbody>
          {pending.map(e => {
            const entered = (eventExpenses[e.id] || []).reduce((s, ex) => s + (ex.amount || 0), 0);
            const status = !eventExpenses[e.id]?.length ? "No Expenses Entered" :
              entered < (e.estimated_cost || 0) ? "Partially Entered" : "Fully Entered";
            return (
              <tr key={e.id} className="border-b last:border-0 hover:bg-secondary/20">
                <td className="py-3 px-4">
                  <Link to={`/events/${e.id}`} className="font-medium text-primary hover:underline">{e.event_name}</Link>
                  <p className="text-xs text-muted-foreground">{e.client_name}</p>
                </td>
                <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{e.event_manager || "-"}</td>
                <td className="py-3 px-4 text-right"><CurrencyDisplay amount={e.estimated_cost} /></td>
                <td className="py-3 px-4 text-right"><CurrencyDisplay amount={entered} /></td>
                <td className="py-3 px-4"><StatusBadge status={status} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}