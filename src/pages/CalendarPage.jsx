import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, CalendarDays, PartyPopper } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addMonths, subMonths, getDay } from "date-fns";

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    Promise.all([
      base44.entities.Event.list("-start_date", 200),
      base44.entities.Meeting.list("-meeting_date", 200),
    ]).then(([e, m]) => {
      setEvents(e);
      setMeetings(m);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  }

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = getDay(monthStart);
  const emptyDays = Array.from({ length: startDayOfWeek }, (_, i) => i);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight font-display">Calendar</h1>

      <Tabs defaultValue="events" className="space-y-4">
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="events">Event Calendar</TabsTrigger>
          <TabsTrigger value="meetings">Meeting Calendar</TabsTrigger>
        </TabsList>

        <div className="flex items-center justify-between">
          <Button variant="outline" size="icon" onClick={() => setCurrentMonth(m => subMonths(m, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="text-lg font-semibold">{format(currentMonth, "MMMM yyyy")}</h2>
          <Button variant="outline" size="icon" onClick={() => setCurrentMonth(m => addMonths(m, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <TabsContent value="events">
          <CalendarGrid days={days} emptyDays={emptyDays} currentMonth={currentMonth} items={events.map(e => ({ ...e, date: e.start_date, label: e.event_name, type: "event" }))} />
        </TabsContent>

        <TabsContent value="meetings">
          <CalendarGrid days={days} emptyDays={emptyDays} currentMonth={currentMonth} items={meetings.map(m => ({ ...m, date: m.meeting_date, label: m.lead_name, type: "meeting" }))} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CalendarGrid({ days, emptyDays, currentMonth, items }) {
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date();

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="grid grid-cols-7">
        {weekdays.map(day => (
          <div key={day} className="py-2 px-1 text-center text-xs font-medium text-muted-foreground border-b bg-secondary/30">{day}</div>
        ))}
        {emptyDays.map(i => <div key={`empty-${i}`} className="min-h-[100px] border-b border-r border-border bg-muted/30" />)}
        {days.map(day => {
          const dayItems = items.filter(item => {
            const itemDate = new Date(item.date);
            return isSameDay(itemDate, day);
          });
          const isToday = isSameDay(day, today);
          return (
            <div key={day.toISOString()} className={`min-h-[100px] border-b border-r border-border p-1 ${isToday ? "bg-primary/5" : ""}`}>
              <p className={`text-xs font-medium mb-1 ${isToday ? "text-primary font-bold" : "text-muted-foreground"}`}>
                {format(day, "d")}
              </p>
              <div className="space-y-0.5">
                {dayItems.slice(0, 3).map((item, i) => (
                  <div key={i} className={`text-[10px] px-1.5 py-0.5 rounded truncate ${item.type === "event" ? "bg-primary/10 text-primary" : "bg-accent/20 text-accent-foreground"}`}>
                    {item.type === "event" ? "🎉" : "📞"} {item.label}
                  </div>
                ))}
                {dayItems.length > 3 && <p className="text-[10px] text-muted-foreground px-1">+{dayItems.length - 3} more</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}