import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Users, CalendarDays, PartyPopper, Receipt, AlertCircle, TrendingUp } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import CurrencyDisplay from "../components/CurrencyDisplay";
import PendingCollectionsTable from "../components/dashboard/PendingCollectionsTable";
import ExpenseEntryTable from "../components/dashboard/ExpenseEntryTable";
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
      base44.entities.Event.list("-created_date", 100),
      base44.entities.Expense.list("-created_date", 500),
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

  const freshLeads = leads.filter(l => l.lead_status === "Fresh").length;
  const upcomingMeetings = meetings.filter(m => new Date(m.meeting_date) >= new Date()).slice(0, 5);
  const activeEvents = events.filter(e => e.event_status !== "Completed" && e.event_status !== "Lost");
  const upcomingEvents = events.filter(e => new Date(e.start_date) >= new Date() && e.event_status !== "Completed" && e.event_status !== "Lost").slice(0, 5);
  const pendingCollection = events.filter(e => e.payment_status !== "Fully Paid" && e.event_status !== "Lost");

  const totalRevenue = events.reduce((s, e) => s + (e.total_event_value || 0), 0);
  const totalReceived = events.reduce((s, e) => s + (e.amount_received || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const estimatedProfit = totalReceived - totalExpenses;

  const eventExpenses = {};
  expenses.forEach(ex => {
    if (!eventExpenses[ex.event_id]) eventExpenses[ex.event_id] = [];
    eventExpenses[ex.event_id].push(ex);
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight font-display">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Sajawat by Genda Phool — Operations Overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Fresh Leads" value={freshLeads} icon={Users} subtitle={`${leads.length} total`} />
        <StatCard title="Upcoming Meetings" value={upcomingMeetings.length} icon={CalendarDays} subtitle="Scheduled" />
        <StatCard title="Active Events" value={activeEvents.length} icon={PartyPopper} subtitle={`${events.length} total`} />
        <StatCard title="Pending Collections" value={pendingCollection.length} icon={AlertCircle} subtitle="events unpaid" />
      </div>

      {/* Finance Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl bg-gradient-to-br from-red-500/10 to-red-500/5 border border-red-200 p-4">
          <p className="text-xs font-medium text-red-600 uppercase tracking-wider">Pending Collections</p>
          <p className="text-xl font-bold mt-1"><CurrencyDisplay amount={totalRevenue - totalReceived} /></p>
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
          <p className="text-xs font-medium text-primary uppercase tracking-wider">Net Profit</p>
          <p className={`text-xl font-bold mt-1 ${estimatedProfit >= 0 ? "" : "text-red-500"}`}><CurrencyDisplay amount={estimatedProfit} /></p>
        </div>
      </div>

      {/* Operational Tabs */}
      <Tabs defaultValue="collections" className="space-y-4">
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="collections" className="gap-2">
            Pending Collections
            {pendingCollection.length > 0 && <span className="bg-red-500 text-white text-[10px] rounded-full px-1.5 py-0.5 font-bold">{pendingCollection.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="expenses">
            Expense Entry Pending
          </TabsTrigger>
        </TabsList>

        <TabsContent value="collections">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-semibold">Events with Pending Client Payments</h3>
              <Link to="/finance" className="text-xs text-primary hover:underline">Full Finance View →</Link>
            </div>
            <PendingCollectionsTable events={events} />
          </div>
        </TabsContent>

        <TabsContent value="expenses">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-3 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-semibold">Events Missing Expense Entries</h3>
              <Link to="/expenses" className="text-xs text-primary hover:underline">All Expenses →</Link>
            </div>
            <ExpenseEntryTable events={events} eventExpenses={eventExpenses} />
          </div>
        </TabsContent>
      </Tabs>

      {/* Lower section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                  <p className="text-xs text-muted-foreground">{format(new Date(m.meeting_date), "MMM d, h:mm a")} • {m.meeting_type}</p>
                </div>
                <StatusBadge status={m.meeting_outcome || "Scheduled"} />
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
                  <p className="text-xs text-muted-foreground">{e.client_name} • {format(new Date(e.start_date), "MMM d, yyyy")}</p>
                </div>
                <StatusBadge status={e.event_status} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}