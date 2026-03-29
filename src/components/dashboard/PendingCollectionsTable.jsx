import { Link } from "react-router-dom";
import CurrencyDisplay from "../CurrencyDisplay";
import StatusBadge from "../StatusBadge";

export default function PendingCollectionsTable({ events }) {
  const pending = events.filter(e => e.payment_status !== "Fully Paid" && e.event_status !== "Lost");

  if (pending.length === 0) {
    return <div className="text-center py-10 text-sm text-muted-foreground">🎉 No pending collections! All caught up.</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-secondary/30">
            <th className="text-left py-3 px-4 font-medium text-muted-foreground">Event</th>
            <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Client</th>
            <th className="text-right py-3 px-4 font-medium text-muted-foreground">Total Value</th>
            <th className="text-right py-3 px-4 font-medium text-muted-foreground">Received</th>
            <th className="text-right py-3 px-4 font-medium text-muted-foreground text-red-500">Pending</th>
            <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Due Date</th>
            <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
            <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden xl:table-cell">Sales Owner</th>
          </tr>
        </thead>
        <tbody>
          {pending.map(e => {
            const pendingAmt = (e.total_event_value || 0) - (e.amount_received || 0);
            const isOverdue = e.payment_due_date && new Date(e.payment_due_date) < new Date();
            return (
              <tr key={e.id} className="border-b last:border-0 hover:bg-secondary/20">
                <td className="py-3 px-4">
                  <Link to={`/events/${e.id}`} className="font-medium text-primary hover:underline">{e.event_name}</Link>
                </td>
                <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{e.client_name}</td>
                <td className="py-3 px-4 text-right"><CurrencyDisplay amount={e.total_event_value} /></td>
                <td className="py-3 px-4 text-right text-green-600"><CurrencyDisplay amount={e.amount_received} /></td>
                <td className="py-3 px-4 text-right font-bold text-red-500"><CurrencyDisplay amount={pendingAmt} /></td>
                <td className={`py-3 px-4 hidden lg:table-cell text-xs ${isOverdue ? "text-red-500 font-semibold" : "text-muted-foreground"}`}>
                  {e.payment_due_date ? `${isOverdue ? "⚠️ " : ""}${e.payment_due_date}` : "-"}
                </td>
                <td className="py-3 px-4"><StatusBadge status={e.payment_status || "Deposit Pending"} /></td>
                <td className="py-3 px-4 hidden xl:table-cell text-muted-foreground">{e.sales_owner || "-"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}