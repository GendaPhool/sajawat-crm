import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Users, CalendarDays, PartyPopper, Receipt, TrendingUp, IndianRupee, Clock, AlertCircle } from "lucide-react";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import CurrencyDisplay from "../components/CurrencyDisplay";
import { format } from "date-fns";

export default function Dashboard() {
  const [leads, setLeads] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [events, setEvents] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      base44.entities.Lead.list("-created_date", 50),
      base44.entities.Meeting.list("-meeting_date", 20),
      base44.entities.Event.list("-created_date", 50),
      base44.entities.Expense.list("-created_date", 50),
    ]).then(([l, m, e, ex]) => {
      setLeads(l);
      setMeetings(m);
      setEvents(e);
      setExpenses(ex);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const newLeadsToday = leads.filter(l => {
    const d = new Date(l.created_date);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  }).length;

  const upcomingMeetings = meetings.filter(m => new Date(m.meeting_date) >= new Date()).slice(0, 5);
  const upcomingEvents = events.filter(e => new Date(e.start_date) >= new Date() && e.event_status !== "Completed").slice(0, 5);
  const recentExpenses = expenses.slice(0, 5);

  const totalRevenue = events.reduce((s, e) => s + (e.total_event_value || 0), 0);
  const totalReceived = events.reduce((s, e) => s + (e.amount_received || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const pendingCollection = totalRevenue - totalReceived;
  const estimatedProfit = totalReceived - totalExpenses;
  const pendingAccounting = events.filter(e => e.accounting_status !== "Accounting Complete").length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight font-display">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Welcome to Sajawat by Genda Phool</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="New Leads Today" value={newLeadsToday} icon={Users} subtitle={`${leads.length} total leads`} />
        <StatCard title="Upcoming Meetings" value={upcomingMeetings.length} icon={CalendarDays} subtitle="This week" />
        <StatCard title="Active Events" value={events.filter(e => e.event_status !== "Completed").length} icon={PartyPopper} subtitle={`${events.length} total events`} />
        <StatCard title="Expenses Logged" value={expenses.length} icon={Receipt} subtitle={<CurrencyDisplay amount={totalExpenses} />} />
      </div>

      {/* Finance Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl bg-gradient-to-br from-red-500/10 to-red-500/5 border border-red-200 p-4">
          <p className="text-xs font-medium text-red-600 uppercase tracking-wider">Pending Collections</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={pendingCollection} /></p>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-green-500/10 to-green-500/5 border border-green-200 p-4">
          <p className="text-xs font-medium text-green-600 uppercase tracking-wider">Total Received</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={totalReceived} /></p>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-amber-500/10 to-amber-500/5 border border-amber-200 p-4">
          <p className="text-xs font-medium text-amber-600 uppercase tracking-wider">Total Expenses</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={totalExpenses} /></p>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 p-4">
          <p className="text-xs font-medium text-primary uppercase tracking-wider">Estimated Profit</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={estimatedProfit} /></p>
        </div>
        <div className="rounded-xl bg-gradient-to-br from-orange-500/10 to-orange-500/5 border border-orange-200 p-4">
          <p className="text-xs font-medium text-orange-600 uppercase tracking-wider">Pending Accounting</p>
          <p className="text-xl font-bold mt-1">{pendingAccounting} events</p>
        </div>
      </div>

      {/* Three Column */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Meetings */}
        <div className="rounded-xl bg-card border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Upcoming Meetings</h3>
            <Link to="/meetings" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {upcomingMeetings.length === 0 && <p className="text-sm text-muted-foreground">No upcoming meetings</p>}
            {upcomingMeetings.map(m => (
              <div key={m.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-secondary/50">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <CalendarDays className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{m.lead_name}</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(m.meeting_date), "MMM d, h:mm a")}</p>
                </div>
                <StatusBadge status={m.meeting_type} />
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="rounded-xl bg-card border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Upcoming Events</h3>
            <Link to="/events" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {upcomingEvents.length === 0 && <p className="text-sm text-muted-foreground">No upcoming events</p>}
            {upcomingEvents.map(e => (
              <Link key={e.id} to={`/events/${e.id}`} className="flex items-center gap-3 p-2.5 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors">
                <div className="h-8 w-8 rounded-full bg-accent/20 flex items-center justify-center shrink-0">
                  <PartyPopper className="h-4 w-4 text-accent" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{e.event_name}</p>
                  <p className="text-xs text-muted-foreground">{e.venue || e.event_location} • {format(new Date(e.start_date), "MMM d")}</p>
                </div>
                <StatusBadge status={e.event_status} />
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Expenses */}
        <div className="rounded-xl bg-card border border-border p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Recent Expenses</h3>
            <Link to="/expenses" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {recentExpenses.length === 0 && <p className="text-sm text-muted-foreground">No expenses logged yet</p>}
            {recentExpenses.map(ex => (
              <div key={ex.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-secondary/50">
                <div className="h-8 w-8 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
                  <Receipt className="h-4 w-4 text-destructive" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{ex.expense_category}</p>
                  <p className="text-xs text-muted-foreground">{ex.vendor_name || "No vendor"}</p>
                </div>
                <p className="text-sm font-semibold"><CurrencyDisplay amount={ex.amount} /></p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}