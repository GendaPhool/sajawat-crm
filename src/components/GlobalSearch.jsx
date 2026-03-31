import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Search, Users, PartyPopper, Store, CalendarDays, CheckSquare, X } from "lucide-react";
import { Input } from "@/components/ui/input";

const TYPE_CONFIG = {
  lead:    { icon: Users,       color: "text-blue-500",   bg: "bg-blue-50",   label: "Lead" },
  event:   { icon: PartyPopper, color: "text-purple-500", bg: "bg-purple-50", label: "Event" },
  vendor:  { icon: Store,       color: "text-green-500",  bg: "bg-green-50",  label: "Vendor" },
  meeting: { icon: CalendarDays,color: "text-amber-500",  bg: "bg-amber-50",  label: "Meeting" },
  todo:    { icon: CheckSquare, color: "text-pink-500",   bg: "bg-pink-50",   label: "To-Do" },
};

export default function GlobalSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (!query.trim() || query.length < 2) { setResults([]); setOpen(false); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      const q = query.toLowerCase();
      const [leads, events, vendors, meetings, todos] = await Promise.all([
        base44.entities.Lead.list("-created_date", 200),
        base44.entities.Event.list("-created_date", 200),
        base44.entities.Vendor.list("-created_date", 200),
        base44.entities.Meeting.list("-meeting_date", 200),
        base44.entities.Todo.list("-created_date", 200),
      ]);

      const items = [
        ...leads.filter(l => l.client_name?.toLowerCase().includes(q) || l.phone?.includes(q) || l.city?.toLowerCase().includes(q))
          .map(l => ({ type: "lead", id: l.id, title: l.client_name, subtitle: `${l.lead_status}${l.city ? " · " + l.city : ""}${l.phone ? " · " + l.phone : ""}`, href: "/leads", action: () => navigate("/leads") })),
        ...events.filter(e => e.event_name?.toLowerCase().includes(q) || e.client_name?.toLowerCase().includes(q) || e.venue?.toLowerCase().includes(q))
          .map(e => ({ type: "event", id: e.id, title: e.event_name, subtitle: `${e.client_name} · ${e.event_status}${e.venue ? " · " + e.venue : ""}`, href: `/events/${e.id}`, action: () => navigate(`/events/${e.id}`) })),
        ...vendors.filter(v => v.vendor_name?.toLowerCase().includes(q) || v.category?.toLowerCase().includes(q) || v.city?.toLowerCase().includes(q))
          .map(v => ({ type: "vendor", id: v.id, title: v.vendor_name, subtitle: `${v.category}${v.city ? " · " + v.city : ""}`, href: `/vendors/${v.id}`, action: () => navigate(`/vendors/${v.id}`) })),
        ...meetings.filter(m => m.lead_name?.toLowerCase().includes(q) || m.meeting_type?.toLowerCase().includes(q))
          .map(m => ({ type: "meeting", id: m.id, title: m.lead_name, subtitle: `${m.meeting_type} · ${m.meeting_outcome || "Scheduled"}`, action: () => navigate("/meetings") })),
        ...todos.filter(t => t.action?.toLowerCase().includes(q) || t.event_name?.toLowerCase().includes(q))
          .map(t => ({ type: "todo", id: t.id, title: t.action, subtitle: `${t.event_name || "To-Do"} · ${t.status}`, action: () => navigate("/todo") })),
      ].slice(0, 12);

      setResults(items);
      setOpen(true);
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (item) => {
    item.action();
    setQuery("");
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative w-full">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
      <Input
        placeholder="Search leads, events, vendors, meetings..."
        className="pl-9 pr-8 bg-secondary/50 border-0 focus-visible:ring-1"
        value={query}
        onChange={e => setQuery(e.target.value)}
        onFocus={() => query.length >= 2 && results.length > 0 && setOpen(true)}
      />
      {query && (
        <button onClick={() => { setQuery(""); setOpen(false); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && (
        <div className="absolute top-full mt-2 left-0 w-full min-w-[360px] max-w-lg rounded-xl border border-border bg-popover shadow-xl z-50 overflow-hidden">
          {loading && <div className="px-4 py-3 text-sm text-muted-foreground">Searching...</div>}
          {!loading && results.length === 0 && <div className="px-4 py-3 text-sm text-muted-foreground">No results for "{query}"</div>}
          {!loading && results.length > 0 && (
            <div className="py-1 max-h-80 overflow-y-auto">
              {results.map((item, i) => {
                const cfg = TYPE_CONFIG[item.type];
                const Icon = cfg.icon;
                return (
                  <button key={`${item.type}-${item.id}-${i}`} onClick={() => handleSelect(item)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-secondary/60 text-left transition-colors">
                    <div className={`h-8 w-8 rounded-lg ${cfg.bg} flex items-center justify-center shrink-0`}>
                      <Icon className={`h-4 w-4 ${cfg.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{item.subtitle}</p>
                    </div>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${cfg.bg} ${cfg.color} shrink-0`}>{cfg.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}