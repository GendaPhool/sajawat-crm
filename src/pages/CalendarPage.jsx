import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, getDay } from "date-fns";

export default function CalendarPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [hoveredItem, setHoveredItem] = useState(null);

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
        <div className="flex items-center justify-between flex-wrap gap-3">
          <TabsList className="bg-secondary/50">
            <TabsTrigger value="events">Events</TabsTrigger>
            <TabsTrigger value="meetings">Meetings</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={() => setCurrentMonth(m => subMonths(m, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <h2 className="text-base font-semibold min-w-[140px] text-center">{format(currentMonth, "MMMM yyyy")}</h2>
            <Button variant="outline" size="icon" onClick={() => setCurrentMonth(m => addMonths(m, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <TabsContent value="events">
          <CalendarGrid
            days={days}
            emptyDays={emptyDays}
            items={events.map(e => ({ ...e, date: e.start_date, label: e.event_name, type: "event", href: `/events/${e.id}` }))}
            navigate={navigate}
            hoveredItem={hoveredItem}
            setHoveredItem={setHoveredItem}
          />
        </TabsContent>
        <TabsContent value="meetings">
          <CalendarGrid
            days={days}
            emptyDays={emptyDays}
            items={meetings.map(m => ({ ...m, date: m.meeting_date, label: m.lead_name, type: "meeting" }))}
            navigate={navigate}
            hoveredItem={hoveredItem}
            setHoveredItem={setHoveredItem}
          />
        </TabsContent>
        <TabsContent value="all">
          <CalendarGrid
            days={days}
            emptyDays={emptyDays}
            items={[
              ...events.map(e => ({ ...e, date: e.start_date, label: e.event_name, type: "event", href: `/events/${e.id}` })),
              ...meetings.map(m => ({ ...m, date: m.meeting_date, label: m.lead_name, type: "meeting" })),
            ]}
            navigate={navigate}
            hoveredItem={hoveredItem}
            setHoveredItem={setHoveredItem}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CalendarGrid({ days, emptyDays, items, navigate, hoveredItem, setHoveredItem }) {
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
            try { return isSameDay(new Date(item.date), day); } catch { return false; }
          });
          const isToday = isSameDay(day, today);
          return (
            <div key={day.toISOString()} className={`min-h-[100px] border-b border-r border-border p-1 relative ${isToday ? "bg-primary/5" : ""}`}>
              <p className={`text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full ${isToday ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                {format(day, "d")}
              </p>
              <div className="space-y-0.5">
                {dayItems.slice(0, 3).map((item, i) => (
                  <div
                    key={i}
                    className={`relative text-[10px] px-1.5 py-0.5 rounded truncate cursor-pointer transition-opacity hover:opacity-80 ${item.type === "event" ? "bg-primary/15 text-primary font-medium" : "bg-amber-100 text-amber-700"}`}
                    onClick={() => item.href && navigate(item.href)}
                    onMouseEnter={() => setHoveredItem({ item, dayKey: day.toISOString() + i })}
                    onMouseLeave={() => setHoveredItem(null)}
                  >
                    {item.type === "event" ? "🎉" : "📞"} {item.label}

                    {/* Tooltip */}
                    {hoveredItem?.dayKey === day.toISOString() + i && (
                      <div className="absolute z-50 bottom-full left-0 mb-1 w-48 rounded-lg border border-border bg-popover p-2 shadow-xl text-xs">
                        <p className="font-semibold">{item.label}</p>
                        {item.type === "event" && (
                          <>
                            {item.client_name && <p className="text-muted-foreground">👤 {item.client_name}</p>}
                            {item.venue && <p className="text-muted-foreground">📍 {item.venue}</p>}
                            {item.event_status && <StatusBadge status={item.event_status} className="mt-1" />}
                          </>
                        )}
                        {item.type === "meeting" && (
                          <>
                            <p className="text-muted-foreground">{item.meeting_type}</p>
                            {item.location && <p className="text-muted-foreground">📍 {item.location}</p>}
                            {item.meeting_outcome && <StatusBadge status={item.meeting_outcome} className="mt-1" />}
                          </>
                        )}
                        {item.href && <p className="text-primary mt-1">Click to open →</p>}
                      </div>
                    )}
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