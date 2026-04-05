import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay,
  addMonths, subMonths, getDay, startOfWeek, endOfWeek, addDays, addWeeks, subWeeks, isSameMonth, parseISO
} from "date-fns";

const VIEWS = ["Month", "Week", "Day"];

export default function CalendarPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState("Month");
  const [typeFilter, setTypeFilter] = useState("all");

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

  const navigate_ = (dir) => {
    if (view === "Month") setCurrentDate(d => dir > 0 ? addMonths(d, 1) : subMonths(d, 1));
    else if (view === "Week") setCurrentDate(d => dir > 0 ? addWeeks(d, 1) : subWeeks(d, 1));
    else setCurrentDate(d => dir > 0 ? addDays(d, 1) : addDays(d, -1));
  };

  const title = view === "Month" ? format(currentDate, "MMMM yyyy")
    : view === "Week" ? `${format(startOfWeek(currentDate), "MMM d")} – ${format(endOfWeek(currentDate), "MMM d, yyyy")}`
    : format(currentDate, "EEEE, MMM d, yyyy");

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  // Build items for given date
  const getItemsForDay = (day) => {
    const items = [];
    if (typeFilter !== "meetings") {
      events.forEach(e => {
        const start = parseISO(e.start_date);
        const end = e.end_date ? parseISO(e.end_date) : start;
        if (day >= start && day <= end) {
          items.push({ ...e, _type: "event", _date: start, label: e.event_name, href: `/events/${e.id}` });
        }
      });
    }
    if (typeFilter !== "events") {
      meetings.forEach(m => {
        const d = new Date(m.meeting_date);
        if (isSameDay(d, day)) {
          items.push({ ...m, _type: "meeting", _date: d, label: m.lead_name });
        }
      });
    }
    return items.sort((a, b) => a._date - b._date);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight font-display">Calendar</h1>

      {/* Meeting detail modal */}
      {selectedMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setSelectedMeeting(null)}>
          <div className="bg-card border border-border rounded-xl p-5 max-w-sm w-full mx-4 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="font-semibold">{selectedMeeting.lead_name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{selectedMeeting.meeting_type}{selectedMeeting.location ? ` · ${selectedMeeting.location}` : ""}</p>
              </div>
              <button onClick={() => setSelectedMeeting(null)} className="text-muted-foreground hover:text-foreground text-lg leading-none">×</button>
            </div>
            <p className="text-sm text-muted-foreground">{format(new Date(selectedMeeting.meeting_date), "EEEE, MMM d 'at' h:mm a")}</p>
            {selectedMeeting.meeting_outcome && <div className="mt-2"><StatusBadge status={selectedMeeting.meeting_outcome} /></div>}
            {selectedMeeting.meeting_notes && <p className="text-sm text-muted-foreground mt-2">{selectedMeeting.meeting_notes}</p>}
            {selectedMeeting.meeting_owner && <p className="text-xs text-muted-foreground mt-2">👤 {selectedMeeting.meeting_owner}</p>}
            {selectedMeeting.lead_id && (
              <button onClick={() => { navigate("/leads"); setSelectedMeeting(null); }} className="mt-3 w-full text-sm text-primary hover:underline text-left">View Lead →</button>
            )}
            {selectedMeeting.event_id && (
              <button onClick={() => { navigate(`/events/${selectedMeeting.event_id}`); setSelectedMeeting(null); }} className="mt-1 w-full text-sm text-primary hover:underline text-left">View Event →</button>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1">
          {VIEWS.map(v => (
            <button key={v} onClick={() => setView(v)} className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-all ${view === v ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>{v}</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => navigate_(-1)}><ChevronLeft className="h-4 w-4" /></Button>
          <button onClick={() => setCurrentDate(new Date())} className="text-sm font-semibold min-w-[200px] text-center hover:text-primary">{title}</button>
          <Button variant="outline" size="icon" onClick={() => navigate_(1)}><ChevronRight className="h-4 w-4" /></Button>
        </div>
        <div className="flex gap-1">
          {[["all", "All"], ["events", "Events"], ["meetings", "Meetings"]].map(([v, l]) => (
            <button key={v} onClick={() => setTypeFilter(v)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${typeFilter === v ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>{l}</button>
          ))}
        </div>
      </div>

      {view === "Month" && <MonthView currentDate={currentDate} getItemsForDay={getItemsForDay} navigate={navigate} onMeetingClick={setSelectedMeeting} onDayClick={(day) => { setCurrentDate(day); setView("Day"); }} />}
      {view === "Week" && <WeekView currentDate={currentDate} getItemsForDay={getItemsForDay} navigate={navigate} onMeetingClick={setSelectedMeeting} />}
      {view === "Day" && <DayView currentDate={currentDate} getItemsForDay={getItemsForDay} navigate={navigate} onMeetingClick={setSelectedMeeting} />}
    </div>
  );
}

function MonthView({ currentDate, getItemsForDay, navigate, onMeetingClick, onDayClick }) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = getDay(monthStart);
  const today = new Date();
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="grid grid-cols-7">
        {weekdays.map(d => <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground border-b bg-secondary/30">{d}</div>)}
        {Array.from({ length: startDayOfWeek }, (_, i) => <div key={`e${i}`} className="min-h-[100px] border-b border-r border-border bg-muted/20" />)}
        {days.map(day => {
          const items = getItemsForDay(day);
          const isToday = isSameDay(day, today);
          return (
            <div key={day.toISOString()} className={`min-h-[80px] border-b border-r border-border p-1 ${isToday ? "bg-primary/5" : ""}`}>
              <p onClick={() => onDayClick(day)} className={`text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full cursor-pointer hover:bg-primary/20 ${isToday ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{format(day, "d")}</p>
              <div className="space-y-0.5">
                {items.slice(0, 3).map((item, i) => (
                <div key={i} onClick={() => item._type === "meeting" ? onMeetingClick(item) : item.href && navigate(item.href)}
                    className={`text-[10px] px-1.5 py-0.5 rounded truncate cursor-pointer hover:opacity-80 ${item._type === "event" ? "bg-primary/15 text-primary font-medium" : "bg-amber-100 text-amber-700"}`}>
                    {item.label}
                  </div>
                ))}
                {items.length > 3 && <p className="text-[10px] text-muted-foreground px-1">+{items.length - 3} more</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeekView({ currentDate, getItemsForDay, navigate, onMeetingClick }) {
  const weekStart = startOfWeek(currentDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = new Date();
  const hours = Array.from({ length: 17 }, (_, i) => i + 7); // 7am to 11pm

  const getMeetingsByHour = (day) => {
    const items = getItemsForDay(day).filter(i => i._type === "meeting");
    const byHour = {};
    items.forEach(item => {
      const h = item._date.getHours();
      if (!byHour[h]) byHour[h] = [];
      byHour[h].push(item);
    });
    return byHour;
  };

  const getDayEvents = (day) => getItemsForDay(day).filter(i => i._type === "event");

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="grid grid-cols-8 border-b bg-secondary/30">
        <div className="py-2 px-2 text-xs text-muted-foreground text-right">Time</div>
        {days.map(day => (
          <div key={day.toISOString()} className={`py-2 text-center border-l border-border ${isSameDay(day, today) ? "bg-primary/10" : ""}`}>
            <p className="text-xs font-medium">{format(day, "EEE")}</p>
            <p className={`text-sm font-bold ${isSameDay(day, today) ? "text-primary" : ""}`}>{format(day, "d")}</p>
          </div>
        ))}
      </div>
      {/* All-day events row */}
      <div className="grid grid-cols-8 border-b bg-muted/20 min-h-[32px]">
        <div className="px-2 py-1 text-xs text-muted-foreground text-right">All day</div>
        {days.map(day => {
          const evts = getDayEvents(day);
          return (
            <div key={day.toISOString()} className="border-l border-border p-0.5 space-y-0.5">
              {evts.map((item, i) => (
                <div key={i} onClick={() => item.href && navigate(item.href)}
                  className="text-[10px] px-1 py-0.5 rounded bg-primary/15 text-primary font-medium truncate cursor-pointer hover:opacity-80">
                  {item.label}
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {/* Hour rows */}
      <div className="overflow-y-auto max-h-[500px]">
        {hours.map(hour => (
          <div key={hour} className="grid grid-cols-8 border-b border-border/50 min-h-[48px]">
            <div className="px-2 py-1 text-xs text-muted-foreground text-right shrink-0">{String(hour).padStart(2, "0")}:00</div>
            {days.map(day => {
              const meetingsByHour = getMeetingsByHour(day);
              const items = meetingsByHour[hour] || [];
              return (
                <div key={day.toISOString()} className="border-l border-border/50 p-0.5 space-y-0.5">
                  {items.map((item, i) => (
                    <div key={i} onClick={() => onMeetingClick(item)} className="text-[10px] px-1 py-0.5 rounded bg-amber-100 text-amber-700 truncate cursor-pointer hover:opacity-80">
                      {format(item._date, "HH:mm")} {item.label}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function DayView({ currentDate, getItemsForDay, navigate, onMeetingClick }) {
  const items = getItemsForDay(currentDate);
  const hours = Array.from({ length: 17 }, (_, i) => i + 7);

  const byHour = {};
  items.filter(i => i._type === "meeting").forEach(item => {
    const h = item._date.getHours();
    if (!byHour[h]) byHour[h] = [];
    byHour[h].push(item);
  });
  const allDayEvents = items.filter(i => i._type === "event");

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {allDayEvents.length > 0 && (
        <div className="p-3 border-b bg-primary/5 space-y-1">
          <p className="text-xs text-muted-foreground font-medium">All Day Events</p>
          {allDayEvents.map((item, i) => (
            <div key={i} onClick={() => item.href && navigate(item.href)}
              className="flex items-center gap-2 p-2 rounded-lg bg-primary/10 cursor-pointer hover:bg-primary/20">
              <span className="text-sm font-medium text-primary">{item.label}</span>
              {item.event_status && <StatusBadge status={item.event_status} />}
            </div>
          ))}
        </div>
      )}
      <div className="overflow-y-auto max-h-[600px]">
        {hours.map(hour => {
          const hItems = byHour[hour] || [];
          return (
            <div key={hour} className="flex border-b border-border/50 min-h-[56px]">
              <div className="w-16 shrink-0 px-3 py-2 text-xs text-muted-foreground text-right">{String(hour).padStart(2, "0")}:00</div>
              <div className="flex-1 border-l border-border/50 p-1 space-y-1">
                {hItems.map((item, i) => (
                  <div key={i} onClick={() => onMeetingClick(item)} className="rounded-lg bg-amber-100 border border-amber-200 p-2 cursor-pointer hover:bg-amber-200 transition-colors">
                    <p className="text-xs font-semibold text-amber-800">{format(item._date, "HH:mm")} – {item.label}</p>
                    {item.meeting_type && <p className="text-xs text-amber-600">{item.meeting_type}{item.location ? ` · ${item.location}` : ""}</p>}
                    {item.meeting_outcome && <StatusBadge status={item.meeting_outcome} className="mt-1" />}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}