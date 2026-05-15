import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, FileText, Image, Download, Trash2, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const FILE_SECTIONS = [
  { key: "Mood Board", label: "Mood Boards", icon: Image, color: "bg-pink-100 text-pink-600" },
  { key: "Discovery Questionnaire", label: "Discovery Questionnaire", icon: FileText, color: "bg-blue-100 text-blue-600" },
  { key: "Agreement Document", label: "Agreement Document", icon: FileText, color: "bg-green-100 text-green-600" },
  { key: "Production Checklist", label: "Production Checklist", icon: FileText, color: "bg-amber-100 text-amber-600" },
  { key: "Element Sheet", label: "Element Sheet", icon: FileText, color: "bg-purple-100 text-purple-600" },
  { key: "Other", label: "Other Files", icon: FolderOpen, color: "bg-secondary text-muted-foreground" },
];

function downloadSampleChecklist() {
  const headers = [
    "Task ID", "Task Name", "Category", "Description", "Phase",
    "Assigned Team Member", "Vendor Name", "Vendor Contact",
    "Start Date", "Handover Deadline", "Completion Date",
    "Status", "Priority", "Notes"
  ];
  const rows = [
    ["T001", "Venue Site Visit", "Venue", "Visit and inspect the venue layout, lighting, power points", "Planning",
      "Event Manager", "The Grand Palace", "+91-9876543210", "2025-01-10", "2025-01-15", "",
      "Pending", "High", "Take measurements and photos"],
    ["T002", "Decor Concept Approval", "Decor", "Finalize decor theme and mood board with client", "Design",
      "Creative Lead", "Floral Dreams Decor", "+91-9876500001", "2025-01-12", "2025-01-20", "",
      "Pending", "High", "Share 3 options for client to choose"],
    ["T003", "Catering Tasting Session", "Catering", "Schedule menu tasting with catering vendor and client", "Planning",
      "Coordinator", "Royal Caterers", "+91-9876500002", "2025-01-15", "2025-01-25", "",
      "Pending", "Medium", "Include vegetarian and non-veg options"],
    ["T004", "Photography Brief", "Photography", "Share event schedule and shot list with photographer", "Pre-Event",
      "Event Manager", "Moments Photography", "+91-9876500003", "2025-02-01", "2025-02-10", "",
      "Pending", "High", "Include family group shot list"],
    ["T005", "Sound & Lighting Setup", "Technical", "Coordinate sound check and lighting rig installation", "Setup",
      "Technical Lead", "Sound Waves AV", "+91-9876500004", "2025-02-14", "2025-02-15", "",
      "Pending", "Urgent", "Setup starts at 6am on event day"],
    ["T006", "Invite Design & Print", "Logistics", "Finalize design, print and dispatch wedding invitations", "Planning",
      "Coordinator", "Print Studio", "+91-9876500005", "2025-01-05", "2025-01-18", "",
      "Completed", "High", "Dispatch via courier and WhatsApp digital"],
    ["T007", "Artist Booking", "Entertainment", "Confirm musician or performer, share event itinerary", "Planning",
      "Event Manager", "Harmony Artists", "+91-9876500006", "2025-01-08", "2025-02-01", "",
      "Pending", "Medium", "Include tech rider and hospitality requirements"],
    ["T008", "Transport Coordination", "Logistics", "Arrange guest pickups, airport transfers and vendor vehicles", "Pre-Event",
      "Logistics Lead", "Swift Travels", "+91-9876500007", "2025-02-10", "2025-02-14", "",
      "Pending", "Medium", "Share guest list and arrival timings"],
    ["T009", "Day-of Briefing Sheet", "Operations", "Prepare and share final briefing document with full team", "Pre-Event",
      "Event Manager", "", "", "2025-02-13", "2025-02-14", "",
      "Pending", "Urgent", "Include all timelines, emergency contacts, vendor positions"],
    ["T010", "Post Event Reconciliation", "Finance", "Collect all vendor invoices and match against budget", "Post-Event",
      "Finance Lead", "", "", "2025-02-17", "2025-02-24", "",
      "Pending", "High", "Submit final P&L report to management"],
  ];

  const csvContent = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "event_production_checklist_template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function FileItem({ f, onDelete }) {
  const isImage = f.file_category === "Mood Board" || f.file_url?.match(/\.(jpg|jpeg|png|gif|webp)$/i);
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
      <div className={`h-7 w-7 rounded flex items-center justify-center shrink-0 ${isImage ? "bg-pink-100" : "bg-secondary"}`}>
        {isImage ? <Image className="h-3.5 w-3.5 text-pink-600" /> : <FileText className="h-3.5 w-3.5 text-muted-foreground" />}
      </div>
      <p className="text-xs font-medium flex-1 truncate">{f.file_name}</p>
      <div className="flex gap-1 shrink-0">
        <a href={f.file_url} target="_blank" rel="noopener noreferrer">
          <Button variant="ghost" size="icon" className="h-6 w-6"><Download className="h-3 w-3" /></Button>
        </a>
        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => onDelete(f.id)}>
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

export default function EventFiles({ eventId }) {
  const [files, setFiles] = useState([]);
  const [uploadSection, setUploadSection] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");

  const load = async () => {
    const data = await base44.entities.FileAttachment.filter({ event_id: eventId });
    setFiles(data);
  };

  useEffect(() => { load(); }, [eventId]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    await base44.entities.FileAttachment.create({
      event_id: eventId,
      file_name: fileName || file.name,
      file_url,
      file_category: uploadSection,
    });
    setUploading(false);
    setUploadSection(null);
    setFile(null);
    setFileName("");
    load();
  };

  const handleDelete = async (id) => {
    await base44.entities.FileAttachment.delete(id);
    load();
  };

  return (
    <div className="space-y-4">
      {FILE_SECTIONS.map(section => {
        const sectionFiles = files.filter(f => f.file_category === section.key);
        const Icon = section.icon;
        return (
          <div key={section.key} className="rounded-xl border border-border overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-secondary/30">
              <div className="flex items-center gap-2">
                <div className={`h-6 w-6 rounded flex items-center justify-center ${section.color}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span className="text-sm font-medium">{section.label}</span>
                {sectionFiles.length > 0 && (
                  <span className="text-xs text-muted-foreground">({sectionFiles.length})</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {section.key === "Production Checklist" && (
                  <Button size="sm" variant="ghost" className="h-7 text-xs gap-1 text-muted-foreground" onClick={downloadSampleChecklist}>
                    <Download className="h-3 w-3" /> Sample CSV
                  </Button>
                )}
                <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={() => setUploadSection(section.key)}>
                  <Plus className="h-3 w-3" /> Upload
                </Button>
              </div>
            </div>
            {sectionFiles.length > 0 ? (
              <div className="p-3 grid grid-cols-1 gap-2">
                {sectionFiles.map(f => <FileItem key={f.id} f={f} onDelete={handleDelete} />)}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground text-center py-3">No files yet</p>
            )}
          </div>
        );
      })}

      <Dialog open={!!uploadSection} onOpenChange={(open) => { if (!open) { setUploadSection(null); setFile(null); setFileName(""); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Upload — {FILE_SECTIONS.find(s => s.key === uploadSection)?.label}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpload} className="space-y-3">
            <div>
              <Label>File *</Label>
              <Input type="file" onChange={e => { setFile(e.target.files[0]); setFileName(e.target.files[0]?.name || ""); }} required />
            </div>
            <div>
              <Label>File Name</Label>
              <Input value={fileName} onChange={e => setFileName(e.target.value)} placeholder="Auto-detected from file" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setUploadSection(null)}>Cancel</Button>
              <Button type="submit" disabled={uploading}>{uploading ? "Uploading..." : "Upload"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}