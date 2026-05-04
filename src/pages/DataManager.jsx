import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Upload, Download, FileText, Users, BarChart2, Package } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

function toCSV(rows) {
  if (!rows || rows.length === 0) return "";
  const keys = Object.keys(rows[0]);
  const header = keys.join(",");
  const body = rows.map(row =>
    keys.map(k => {
      const val = row[k] ?? "";
      const str = String(val).replace(/"/g, '""');
      return str.includes(",") || str.includes("\n") || str.includes('"') ? `"${str}"` : str;
    }).join(",")
  );
  return [header, ...body].join("\n");
}

function downloadCSV(filename, csvString) {
  const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function parseCSV(text) {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map(line => {
    const values = [];
    let cur = "", inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQuotes = !inQuotes; }
      else if (ch === "," && !inQuotes) { values.push(cur); cur = ""; }
      else { cur += ch; }
    }
    values.push(cur);
    const obj = {};
    headers.forEach((h, i) => { obj[h] = values[i]?.replace(/^"|"$/g, "") ?? ""; });
    return obj;
  });
}

function ActionCard({ icon: Icon, title, description, color, children }) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-3">
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-semibold text-sm">{title}</h3>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export default function DataManager() {
  const { toast } = useToast();
  const [uploading, setUploading] = useState({});
  const [downloading, setDownloading] = useState({});

  const setFlag = (setter, key, val) => setter(prev => ({ ...prev, [key]: val }));

  // ── DOWNLOAD helpers ──────────────────────────────────────────────────────

  const downloadLeads = async () => {
    setFlag(setDownloading, "leads", true);
    const data = await base44.entities.Lead.list("-created_date", 1000).catch(() => []);
    downloadCSV("leads.csv", toCSV(data));
    setFlag(setDownloading, "leads", false);
    toast({ title: "Leads exported", description: `${data.length} records downloaded.` });
  };

  const downloadEvents = async () => {
    setFlag(setDownloading, "events", true);
    const data = await base44.entities.Event.list("-created_date", 1000).catch(() => []);
    downloadCSV("events.csv", toCSV(data));
    setFlag(setDownloading, "events", false);
    toast({ title: "Events exported", description: `${data.length} records downloaded.` });
  };

  const downloadLeadsAndEvents = async () => {
    setFlag(setDownloading, "leadsevents", true);
    const [leads, events] = await Promise.all([
      base44.entities.Lead.list("-created_date", 1000).catch(() => []),
      base44.entities.Event.list("-created_date", 1000).catch(() => []),
    ]);
    downloadCSV("leads.csv", toCSV(leads));
    downloadCSV("events.csv", toCSV(events));
    setFlag(setDownloading, "leadsevents", false);
    toast({ title: "Exported", description: `${leads.length} leads and ${events.length} events downloaded.` });
  };

  const downloadFinancial = async () => {
    setFlag(setDownloading, "finance", true);
    const [events, expenses, payments] = await Promise.all([
      base44.entities.Event.list("-start_date", 1000).catch(() => []),
      base44.entities.Expense.list("-created_date", 2000).catch(() => []),
      base44.entities.ClientPayment.list("-payment_date", 2000).catch(() => []),
    ]);

    // Event-wise financial summary
    const summary = events.map(ev => {
      const evExpenses = expenses.filter(e => e.event_id === ev.id);
      const evPayments = payments.filter(p => p.event_id === ev.id);
      const totalExpenses = evExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const totalReceived = evPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const eventValue = Number(ev.total_event_value) || 0;
      const profit = eventValue - totalExpenses;
      return {
        event_name: ev.event_name,
        client_name: ev.client_name,
        start_date: ev.start_date,
        event_status: ev.event_status,
        total_event_value: eventValue,
        total_expenses: totalExpenses,
        amount_received: totalReceived,
        outstanding: eventValue - totalReceived,
        gross_profit: profit,
        profit_margin_pct: eventValue > 0 ? ((profit / eventValue) * 100).toFixed(1) : 0,
      };
    });

    downloadCSV("financial_summary.csv", toCSV(summary));
    downloadCSV("expenses_detail.csv", toCSV(expenses));
    downloadCSV("payments_detail.csv", toCSV(payments));
    setFlag(setDownloading, "finance", false);
    toast({ title: "Financial data exported", description: "3 files downloaded: summary, expenses, payments." });
  };

  const downloadVendors = async () => {
    setFlag(setDownloading, "vendors", true);
    const data = await base44.entities.Vendor.list("-created_date", 1000).catch(() => []);
    downloadCSV("vendors.csv", toCSV(data));
    setFlag(setDownloading, "vendors", false);
    toast({ title: "Vendors exported", description: `${data.length} records downloaded.` });
  };

  // ── UPLOAD helpers ────────────────────────────────────────────────────────

  const handleUpload = async (entity, key, file, requiredFields = []) => {
    if (!file) return;
    setFlag(setUploading, key, true);
    const text = await file.text();
    const rows = parseCSV(text);
    if (rows.length === 0) {
      toast({ title: "No data", description: "The CSV file appears to be empty.", variant: "destructive" });
      setFlag(setUploading, key, false);
      return;
    }
    // Strip system fields
    const clean = rows.map(r => {
      const obj = { ...r };
      delete obj.id; delete obj.created_date; delete obj.updated_date; delete obj.created_by;
      // Convert empty strings to undefined
      Object.keys(obj).forEach(k => { if (obj[k] === "") delete obj[k]; });
      return obj;
    });
    await base44.entities[entity].bulkCreate(clean);
    setFlag(setUploading, key, false);
    toast({ title: "Upload complete", description: `${clean.length} ${entity} records imported.` });
  };

  const fileInput = (key, entity, requiredFields) => {
    const el = document.createElement("input");
    el.type = "file";
    el.accept = ".csv";
    el.onchange = (e) => handleUpload(entity, key, e.target.files[0], requiredFields);
    el.click();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display tracking-tight">Data Manager</h1>
        <p className="text-sm text-muted-foreground mt-1">Import and export your data as CSV files.</p>
      </div>

      {/* Leads */}
      <ActionCard
        icon={Users}
        title="Leads"
        description="Upload leads from a CSV or download all lead data."
        color="bg-blue-100 text-blue-600"
      >
        <Button
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={uploading.leads}
          onClick={() => fileInput("leads", "Lead")}
        >
          <Upload className="h-4 w-4" />
          {uploading.leads ? "Uploading..." : "Upload Leads CSV"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={downloading.leads}
          onClick={downloadLeads}
        >
          <Download className="h-4 w-4" />
          {downloading.leads ? "Exporting..." : "Download Leads CSV"}
        </Button>
      </ActionCard>

      {/* Events */}
      <ActionCard
        icon={FileText}
        title="Leads & Events"
        description="Download all lead and event data as CSV files."
        color="bg-purple-100 text-purple-600"
      >
        <Button
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={downloading.leadsevents}
          onClick={downloadLeadsAndEvents}
        >
          <Download className="h-4 w-4" />
          {downloading.leadsevents ? "Exporting..." : "Download Leads + Events CSV"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={downloading.events}
          onClick={downloadEvents}
        >
          <Download className="h-4 w-4" />
          {downloading.events ? "Exporting..." : "Download Events Only"}
        </Button>
      </ActionCard>

      {/* Financial */}
      <ActionCard
        icon={BarChart2}
        title="Financial Data & P&L"
        description="Download event-wise financial summary, expenses, and payment details."
        color="bg-green-100 text-green-600"
      >
        <Button
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={downloading.finance}
          onClick={downloadFinancial}
        >
          <Download className="h-4 w-4" />
          {downloading.finance ? "Exporting..." : "Download Financial Data (3 files)"}
        </Button>
        <p className="w-full text-xs text-muted-foreground">Exports: financial_summary.csv · expenses_detail.csv · payments_detail.csv</p>
      </ActionCard>

      {/* Vendors */}
      <ActionCard
        icon={Package}
        title="Vendors"
        description="Upload vendor records from CSV or download all vendor data."
        color="bg-amber-100 text-amber-600"
      >
        <Button
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={uploading.vendors}
          onClick={() => fileInput("vendors", "Vendor")}
        >
          <Upload className="h-4 w-4" />
          {uploading.vendors ? "Uploading..." : "Upload Vendors CSV"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={downloading.vendors}
          onClick={downloadVendors}
        >
          <Download className="h-4 w-4" />
          {downloading.vendors ? "Exporting..." : "Download Vendors CSV"}
        </Button>
      </ActionCard>

      <p className="text-xs text-muted-foreground text-center pb-4">
        When uploading, ensure your CSV has the correct column headers. System fields (id, created_date) are ignored automatically.
      </p>
    </div>
  );
}