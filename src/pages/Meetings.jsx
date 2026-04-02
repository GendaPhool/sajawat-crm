import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, CalendarDays, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import MeetingFormDialog from "../components/meetings/MeetingFormDialog";
import { format } from "date-fns";

const GROUPS = ["Upcoming", "Follow-ups", "Completed"];
const OUTCOMES = ["Scheduled", "Completed - Positive", "Completed - Needs Follow-up", "Completed - Not Interested", "Cancelled", "No Show"];

export default function Meetings() {
  const [meetings, setMeetings] = useState([]);
  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState(null);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("Upcoming");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [outcomeFilter, setOutcomeFilter] = useState("all");

  const loadMeetings = async () => {
    const [data, leadData, userData, eventData] = await Promise.all([
      base44.entities.Meeting.list("-meeting_date", 200),
      base44.entities.Lead.list("-created_date", 200),
      base44.entities.User.list().catch(() => []),
      base44.entities.Event.list("-created_date", 200).catch(() => []),
    ]);
    setMeetings(data);
    setLeads(leadData);
    setUsers(userData);
    setEvents(eventData);
    setLoading(false);
  };

  useEffect(() => { loadMeetings(); }, []);

  const handleSave = async (data) => {
    if (editingMeeting) {
      await base44.entities.Meeting.update(editingMeeting.id, data);
    } else {
      await base44.entities.Meeting.create(data);
    }
    setShowForm(false);
    setEditingMeeting(null);
    loadMeetings();
  };

  const handleDelete = async (id) => {
    await base44.entities.Meeting.delete(id);
    loadMeetings();
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;

  const now = new Date();
  const filtered = meetings.filter(m => {
    const matchSearch = !search || m.lead_name?.toLowerCase().includes(search.toLowerCase());
    const matchOwner = ownerFilter === "all" || m.meeting_owner === ownerFilter;
    const matchOutcome = outcomeFilter === "all" || m.meeting_outcome === outcomeFilter;
    return matchSearch && matchOwner && matchOutcome;
  });

  const grouped = {
    "Upcoming": filtered.filter(m => new Date(m.meeting_date) >= now && m.meeting_outcome === "Scheduled"),
    "Follow-ups": filtered.filter(m => m.meeting_outcome === "Completed - Needs Follow-up"),
    "Completed": filtered.filter(m => m.meeting_outcome && m.meeting_outcome !== "Scheduled" && m.meeting_outcome !== "Completed - Needs Follow-up"),
  };

  const activeMeetings = grouped[groupFilter] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Meetings</h1>
          <p className="text-sm text-muted-foreground mt-1">{grouped["Upcoming"].length} upcoming · {grouped["Follow-ups"].length} follow-ups</p>
        </div>
        <Button onClick={() => { setEditingMeeting(null); setShowForm(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Schedule Meeting
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search meetings..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          {GROUPS.map(g => (
            <button key={g} onClick={() => setGroupFilter(g)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-all ${groupFilter === g ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border hover:bg-secondary"}`}>
              {g} {grouped[g]?.length > 0 && <span className="ml-1 font-bold">({grouped[g].length})</span>}
            </button>
          ))}
          <div className="flex gap-2 ml-auto flex-wrap">
            <Select value={ownerFilter} onValueChange={setOwnerFilter}>
              <SelectTrigger className="h-8 text-xs w-auto min-w-[140px]"><SelectValue placeholder="Owner" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Owners</SelectItem>
                {users.map(u => <SelectItem key={u.id} value={u.full_name}>{u.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={outcomeFilter} onValueChange={setOutcomeFilter}>
              <SelectTrigger className="h-8 text-xs w-auto min-w-[160px]"><SelectValue placeholder="Outcome" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Outcomes</SelectItem>
                {OUTCOMES.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {meetings.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No meetings scheduled" description="Schedule your first client meeting" action={<Button onClick={() => setShowForm(true)}>Schedule Meeting</Button>} />
      ) : activeMeetings.length === 0 ? (
        <div className="text-center py-10 text-sm text-muted-foreground">No meetings in this group</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeMeetings.map(m => (
            <div key={m.id} className="rounded-xl bg-card border border-border p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-semibold">{m.lead_name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{m.meeting_type}{m.location ? ` · ${m.location}` : ""}</p>
                  {m.meeting_owner && <p className="text-xs text-muted-foreground">👤 {m.meeting_owner}</p>}
                </div>
                <StatusBadge status={m.meeting_outcome || "Scheduled"} />
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5" />
                {format(new Date(m.meeting_date), "MMM d, yyyy 'at' h:mm a")}
              </div>
              {m.meeting_notes && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{m.meeting_notes}</p>}
              <div className="flex gap-2 mt-3 pt-3 border-t border-border">
                <Button variant="outline" size="sm" onClick={() => { setEditingMeeting(m); setShowForm(true); }}>Edit</Button>
                <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(m.id)}>Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <MeetingFormDialog open={showForm} onOpenChange={setShowForm} meeting={editingMeeting} onSave={handleSave} leads={leads} events={events} users={users} />
    </div>
  );
}