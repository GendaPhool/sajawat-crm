import { useState, useEffect, useRef } from "react";
import { Bell } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { format, isPast, isToday, addDays } from "date-fns";
import { Link } from "react-router-dom";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const ref = useRef(null);

  useEffect(() => {
    const load = async () => {
      const [todos, meetings] = await Promise.all([
        base44.entities.Todo.list("-created_date", 100).catch(() => []),
        base44.entities.Meeting.list("-meeting_date", 50).catch(() => []),
      ]);

      const now = new Date();
      const soon = addDays(now, 3);
      const notifs = [];

      todos.filter(t => t.status !== "Done").forEach(t => {
        if (t.due_date) {
          const d = new Date(t.due_date);
          if (isPast(d) && !isToday(d)) {
            notifs.push({ type: "overdue", label: `Overdue: ${t.action}`, sub: t.event_name, link: "/todo", date: t.due_date, color: "text-red-500", dot: "bg-red-500" });
          } else if (isToday(d)) {
            notifs.push({ type: "today", label: `Due Today: ${t.action}`, sub: t.event_name, link: "/todo", date: t.due_date, color: "text-amber-500", dot: "bg-amber-500" });
          }
        }
      });

      meetings.filter(m => {
        const d = new Date(m.meeting_date);
        return d >= now && d <= soon && m.meeting_outcome === "Scheduled";
      }).forEach(m => {
        notifs.push({ type: "meeting", label: `Meeting: ${m.meeting_type} with ${m.lead_name}`, sub: format(new Date(m.meeting_date), "MMM d, h:mm a"), link: "/meetings", date: m.meeting_date, color: "text-blue-500", dot: "bg-blue-500" });
      });

      notifs.sort((a, b) => new Date(a.date) - new Date(b.date));
      setNotifications(notifs);
    };
    load();
  }, []);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const count = notifications.length;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="relative p-2 rounded-lg hover:bg-secondary transition-colors"
      >
        <Bell className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-80 rounded-xl border border-border bg-card shadow-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-secondary/30">
            <p className="text-sm font-semibold">Notifications</p>
            <p className="text-xs text-muted-foreground">{count} pending item{count !== 1 ? "s" : ""}</p>
          </div>
          {count === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-2xl mb-1">🎉</p>
              <p className="text-sm text-muted-foreground">All caught up!</p>
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-border/50">
              {notifications.map((n, i) => (
                <Link key={i} to={n.link} onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-secondary/40 transition-colors">
                  <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${n.dot}`} />
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold ${n.color}`}>{n.label}</p>
                    {n.sub && <p className="text-xs text-muted-foreground mt-0.5 truncate">{n.sub}</p>}
                  </div>
                </Link>
              ))}
            </div>
          )}
          <div className="border-t border-border px-4 py-2">
            <Link to="/todo" onClick={() => setOpen(false)} className="text-xs text-primary hover:underline">View all to-dos →</Link>
          </div>
        </div>
      )}
    </div>
  );
}