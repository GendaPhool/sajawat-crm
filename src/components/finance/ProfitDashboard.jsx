import CurrencyDisplay from "../CurrencyDisplay";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from "recharts";

const COLORS = ["hsl(245, 58%, 51%)", "hsl(36, 95%, 52%)", "hsl(160, 60%, 45%)", "hsl(340, 75%, 55%)", "hsl(200, 70%, 50%)"];

export default function ProfitDashboard({ events, eventExpenses }) {
  const eventData = events.map(e => {
    const totalExp = (eventExpenses[e.id] || []).reduce((s, ex) => s + (ex.amount || 0), 0);
    const profit = (e.amount_received || 0) - totalExp;
    const margin = e.total_event_value ? ((profit / e.total_event_value) * 100).toFixed(1) : 0;
    return { ...e, totalExpenses: totalExp, profit, margin: Number(margin) };
  });

  const totalRevenue = eventData.reduce((s, e) => s + (e.amount_received || 0), 0);
  const totalExpenses = eventData.reduce((s, e) => s + e.totalExpenses, 0);
  const totalProfit = totalRevenue - totalExpenses;
  const avgMargin = eventData.length ? (eventData.reduce((s, e) => s + e.margin, 0) / eventData.length).toFixed(1) : 0;

  const chartData = eventData.slice(0, 10).map(e => ({
    name: e.event_name?.length > 15 ? e.event_name.slice(0, 15) + "..." : e.event_name,
    revenue: e.amount_received || 0,
    expenses: e.totalExpenses,
    profit: e.profit,
  }));

  const categoryData = {};
  Object.values(eventExpenses).flat().forEach(ex => {
    const cat = ex.expense_category || "Other";
    categoryData[cat] = (categoryData[cat] || 0) + (ex.amount || 0);
  });
  const pieData = Object.entries(categoryData).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl bg-green-50 border border-green-200 p-4">
          <p className="text-xs font-medium text-green-600 uppercase tracking-wider">Total Revenue</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={totalRevenue} /></p>
        </div>
        <div className="rounded-xl bg-red-50 border border-red-200 p-4">
          <p className="text-xs font-medium text-red-600 uppercase tracking-wider">Total Expenses</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={totalExpenses} /></p>
        </div>
        <div className="rounded-xl bg-primary/5 border border-primary/20 p-4">
          <p className="text-xs font-medium text-primary uppercase tracking-wider">Net Profit</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={totalProfit} /></p>
        </div>
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
          <p className="text-xs font-medium text-amber-600 uppercase tracking-wider">Avg Margin</p>
          <p className="text-xl font-bold mt-1">{avgMargin}%</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-card border border-border p-5">
          <h3 className="text-sm font-semibold mb-4">Revenue vs Expenses by Event</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)} />
                <Bar dataKey="revenue" fill="hsl(160, 60%, 45%)" name="Revenue" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" fill="hsl(0, 84%, 60%)" name="Expenses" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-muted-foreground text-center py-12">No data yet</p>}
        </div>

        <div className="rounded-xl bg-card border border-border p-5">
          <h3 className="text-sm font-semibold mb-4">Expense Breakdown by Category</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-muted-foreground text-center py-12">No expenses yet</p>}
        </div>
      </div>

      {/* Event Profitability Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b"><h3 className="text-sm font-semibold">Event-wise Profitability</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-secondary/30">
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Event</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Client</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Event Value</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Expenses</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Net Profit</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Margin</th>
              </tr>
            </thead>
            <tbody>
              {eventData.map(e => (
                <tr key={e.id} className="border-b last:border-0 hover:bg-secondary/20">
                  <td className="py-3 px-4 font-medium">{e.event_name}</td>
                  <td className="py-3 px-4 hidden md:table-cell text-muted-foreground">{e.client_name}</td>
                  <td className="py-3 px-4 text-right"><CurrencyDisplay amount={e.total_event_value} /></td>
                  <td className="py-3 px-4 text-right"><CurrencyDisplay amount={e.totalExpenses} /></td>
                  <td className={`py-3 px-4 text-right font-semibold ${e.profit >= 0 ? "text-green-600" : "text-red-500"}`}><CurrencyDisplay amount={e.profit} /></td>
                  <td className={`py-3 px-4 text-right font-medium ${e.margin >= 0 ? "text-green-600" : "text-red-500"}`}>{e.margin}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}