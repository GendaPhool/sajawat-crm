import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, FileText, Image, Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const categories = ["Decor Design", "Vendor Quotation", "Contract", "Floor Plan", "Reference Image", "Invoice", "Other"];

export default function EventFiles({ eventId }) {
  const [files, setFiles] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ file_name: "", file_category: "Other", notes: "" });
  const [file, setFile] = useState(null);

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
      file_name: form.file_name || file.name,
      file_url,
      file_category: form.file_category,
      notes: form.notes,
    });
    setUploading(false);
    setShowForm(false);
    setFile(null);
    setForm({ file_name: "", file_category: "Other", notes: "" });
    load();
  };

  const handleDelete = async (id) => {
    await base44.entities.FileAttachment.delete(id);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold">Files & Documents ({files.length})</h3>
        <Button size="sm" onClick={() => setShowForm(true)} className="gap-1">
          <Plus className="h-3.5 w-3.5" /> Upload File
        </Button>
      </div>

      {files.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">No files uploaded yet</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {files.map(f => (
            <div key={f.id} className="rounded-lg border border-border bg-card p-3 flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                {f.file_category === "Reference Image" || f.file_category === "Decor Design" ? <Image className="h-5 w-5 text-primary" /> : <FileText className="h-5 w-5 text-primary" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{f.file_name}</p>
                <p className="text-xs text-muted-foreground">{f.file_category}</p>
              </div>
              <div className="flex gap-1">
                <a href={f.file_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="ghost" size="icon" className="h-8 w-8"><Download className="h-3.5 w-3.5" /></Button>
                </a>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(f.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Upload File</DialogTitle></DialogHeader>
          <form onSubmit={handleUpload} className="space-y-3">
            <div>
              <Label>File *</Label>
              <Input type="file" onChange={e => setFile(e.target.files[0])} required />
            </div>
            <div><Label>File Name</Label><Input value={form.file_name} onChange={e => setForm(f => ({ ...f, file_name: e.target.value }))} placeholder="Auto-detected from file" /></div>
            <div>
              <Label>Category</Label>
              <Select value={form.file_category} onValueChange={v => setForm(f => ({ ...f, file_category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" disabled={uploading}>{uploading ? "Uploading..." : "Upload"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}