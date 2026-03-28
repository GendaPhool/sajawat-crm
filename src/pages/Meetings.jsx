import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatusBadge from "../components/StatusBadge";
import EmptyState from "../components/EmptyState";
import MeetingFormDialog from "../components/meetings/MeetingFormDialog";
import { format } from "date-fns";

export default function Meetings() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState(null);

  const loadMeetings = async () => {
    const data = await base44.entities.Meeting.list("-meeting_date", 100);
    setMeetings(data);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const upcoming = meetings.filter(m => new Date(m.meeting_date) >= new Date());
  const past = meetings.filter(m => new Date(m.meeting_date) < new Date());

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight font-display">Meetings</h1>
          <p className="text-sm text-muted-foreground mt-1">{upcoming.length} upcoming, {past.length} past</p>
        </div>
        <Button onClick={() => { setEditingMeeting(null); setShowForm(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Schedule Meeting
        </Button>
      </div>

      {meetings.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No meetings scheduled" description="Schedule your first client meeting" action={<Button onClick={() => setShowForm(true)}>Schedule Meeting</Button>} />
      ) : (
        <div className="space-y-6">
          {upcoming.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Upcoming</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {upcoming.map(m => (
                  <div key={m.id} className="rounded-xl bg-card border border-border p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold">{m.lead_name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{m.meeting_type} {m.location && `• ${m.location}`}</p>
                      </div>
                      <StatusBadge status={m.meeting_outcome || "Scheduled"} />
                    </div>
                    <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {format(new Date(m.meeting_date), "MMM d, yyyy 'at' h:mm a")}
                    </div>
                    {m.meeting_notes && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{m.meeting_notes}</p>}
                    <div className="flex gap-2 mt-3">
                      <Button variant="outline" size="sm" onClick={() => { setEditingMeeting(m); setShowForm(true); }}>Edit</Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(m.id)}>Delete</Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {past.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Past Meetings</h2>
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-secondary/30">
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Lead</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Type</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Outcome</th>
                    </tr>
                  </thead>
                  <tbody>
                    {past.map(m => (
                      <tr key={m.id} className="border-b last:border-0 hover:bg-secondary/20">
                        <td className="py-3 px-4 font-medium">{m.lead_name}</td>
                        <td className="py-3 px-4 hidden md:table-cell">{m.meeting_type}</td>
                        <td className="py-3 px-4 text-muted-foreground">{format(new Date(m.meeting_date), "MMM d, h:mm a")}</td>
                        <td className="py-3 px-4"><StatusBadge status={m.meeting_outcome || "Scheduled"} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      <MeetingFormDialog open={showForm} onOpenChange={setShowForm} meeting={editingMeeting} onSave={handleSave} />
    </div>
  );
}