import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { CheckCircle2, Download, Printer, Globe, Instagram, Facebook, MessageCircle, Mail, Phone, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

function parsePastedTable(text) {
  if (!text || !text.trim()) return [];
  return text.trim().split("\n").map(row => row.split("\t").map(cell => cell.trim()));
}

export default function QuotationView() {
  const { id } = useParams();
  const [quote, setQuote] = useState(null);
  const [brand, setBrand] = useState(null);
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      const quotes = await base44.entities.Quotation.filter({ id });
      if (!quotes.length) { setLoading(false); return; }
      const q = quotes[0];
      setQuote(q);
      setAccepted(q.status === "Accepted");
      const [brands, events] = await Promise.all([
        base44.entities.BrandSettings.list().catch(() => []),
        q.event_id ? base44.entities.Event.filter({ id: q.event_id }).catch(() => []) : [],
      ]);
      setBrand(brands[0] || null);
      setEvent(events[0] || null);
      setLoading(false);
    };
    load();
  }, [id]);

  const handleAccept = async () => {
    setAccepting(true);
    await base44.entities.Quotation.update(quote.id, { status: "Accepted", accepted_at: new Date().toISOString() });
    setAccepted(true);
    setAccepting(false);
  };

  const handlePrint = () => window.print();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>
  );

  if (!quote) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-muted-foreground">Quotation not found.</p>
    </div>
  );

  const tableRows = parsePastedTable(quote.table_data || "");
  const logoUrl = brand?.logo_url;
  const companyName = brand?.company_name || "Sajawat";
  const tagline = brand?.tagline;
  const contactEmail = brand?.email;
  const contactPhone = brand?.phone;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 print:py-0 print:px-0 print:bg-white">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* Action bar */}
      <div className="no-print max-w-3xl mx-auto mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Quotation #{quote.quote_number || `v${quote.version}`}</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handlePrint}>
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </Button>
        </div>
      </div>

      {/* Quote document */}
      <div ref={printRef} className="max-w-3xl mx-auto bg-white rounded-xl shadow-lg overflow-hidden print:shadow-none print:rounded-none" style={{overflowX:"auto"}}>
        {/* HEADER - compact left-aligned */}
        <div className="px-8 py-5 flex items-start gap-5" style={{background: "linear-gradient(135deg, #fff5f9 0%, #ffeef5 100%)", borderBottom: "1px solid #ffd6e8"}}>
          {logoUrl ? (
            <img src={logoUrl} alt="Logo" className="h-14 w-14 object-contain rounded-xl shrink-0" style={{background:"rgba(255,255,255,0.6)"}} />
          ) : (
            <div className="h-14 w-14 rounded-xl flex items-center justify-center shrink-0" style={{background:"#ffd6e8"}}>
              <span className="font-bold text-xl" style={{color:"#be185d"}}>{companyName.charAt(0)}</span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-bold text-xl tracking-tight" style={{color:"#9d174d"}}>{companyName}</h1>
              {brand?.gst_number && <span className="text-xs px-2 py-0.5 rounded" style={{background:"#ffd6e8",color:"#9d174d"}}>GST: {brand.gst_number}</span>}
            </div>
            {tagline && <p className="text-sm mt-0.5" style={{color:"#be185d",opacity:0.8}}>{tagline}</p>}
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{color:"#be185d",opacity:0.75}}>
              {brand?.address && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{brand.address}</span>}
              {contactPhone && <a href={`tel:${contactPhone}`} className="flex items-center gap-1 hover:opacity-100"><Phone className="h-3 w-3" />{contactPhone}</a>}
              {contactEmail && <a href={`mailto:${contactEmail}`} className="flex items-center gap-1 hover:opacity-100"><Mail className="h-3 w-3" />{contactEmail}</a>}
              {brand?.website && <a href={brand.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:opacity-100"><Globe className="h-3 w-3" />{brand.website.replace(/^https?:\/\//, "")}</a>}
              {brand?.instagram && <a href={brand.instagram.startsWith("http") ? brand.instagram : `https://instagram.com/${brand.instagram.replace("@","")}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:opacity-100"><Instagram className="h-3 w-3" />{brand.instagram}</a>}
              {brand?.facebook && <a href={brand.facebook} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:opacity-100"><Facebook className="h-3 w-3" />Facebook</a>}
              {brand?.whatsapp && <a href={`https://wa.me/${brand.whatsapp.replace(/[^0-9]/g,"")}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:opacity-100"><MessageCircle className="h-3 w-3" />{brand.whatsapp}</a>}
            </div>
          </div>
        </div>

        {/* Quote meta */}
        <div className="px-8 py-4 flex flex-wrap gap-4 justify-between border-b" style={{background:"#fffaf9"}}>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">Prepared for</p>
            <p className="text-lg font-bold text-gray-800 mt-0.5">{quote.client_name}</p>
            {event?.client_phone && <p className="text-sm text-gray-500">{event.client_phone}</p>}
            {quote.sent_to_email && <p className="text-sm text-gray-500">{quote.sent_to_email}</p>}
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500 uppercase tracking-wider">Quotation</p>
            <p className="text-lg font-bold text-gray-800 mt-0.5">{quote.quote_number || `Quote v${quote.version}`}</p>
            <p className="text-sm text-gray-500">Version {quote.version}</p>
            {quote.valid_until && <p className="text-sm text-red-500 font-medium">Valid until: {quote.valid_until}</p>}
          </div>
        </div>

        {/* Event details */}
        <div className="px-8 py-4 border-b" style={{background: "#fff0f6"}}>
          <p className="text-sm text-gray-600">
            <span className="font-semibold">Event:</span> {quote.event_name}
            {event?.start_date && <span> · {event.start_date}</span>}
            {event?.venue && <span> · {event.venue}</span>}
          </p>
        </div>

        {/* Table */}
        <div className="px-8 py-6">
          {tableRows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-indigo-50">
                    {tableRows[0].map((cell, i) => (
                      <th key={i} className="text-left py-3 px-4 font-semibold text-indigo-800 border border-indigo-100">{cell}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableRows.slice(1).map((row, ri) => (
                    <tr key={ri} className={ri % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="py-2.5 px-4 border border-gray-100">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-400 italic">No line items.</p>
          )}

          {/* Totals */}
          <div className="mt-5 flex justify-end">
            <div className="w-64 space-y-1.5">
              {quote.subtotal && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">₹{Number(quote.subtotal).toLocaleString("en-IN")}</span>
                </div>
              )}
              {quote.gst_rate != null && quote.gst_amount != null && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">GST ({quote.gst_rate}%)</span>
                  <span className="font-medium">₹{Number(quote.gst_amount).toLocaleString("en-IN")}</span>
                </div>
              )}
              {quote.total_amount && (
                <div className="flex justify-between text-base font-bold border-t pt-2 mt-2">
                  <span>Total</span>
                  <span className="text-indigo-700">₹{Number(quote.total_amount).toLocaleString("en-IN")}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Notes */}
        {quote.notes && (
          <div className="px-8 pb-4">
            <p className="text-sm text-gray-600 bg-amber-50 border border-amber-100 rounded-lg p-3">
              <span className="font-semibold">Notes: </span>{quote.notes}
            </p>
          </div>
        )}

        {/* Accept button */}
        <div className="no-print px-8 py-5 border-t border-gray-100 bg-gray-50">
          {accepted ? (
            <div className="flex items-center gap-3 text-green-700 bg-green-50 border border-green-200 rounded-xl p-4">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <div>
                <p className="font-semibold">Quotation Accepted</p>
                <p className="text-sm text-green-600">Thank you! The team will be in touch shortly.</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between flex-wrap gap-3">
              <p className="text-sm text-gray-600">Review the details above and accept to confirm your interest.</p>
              <Button
                onClick={handleAccept}
                disabled={accepting}
                className="gap-2 bg-green-600 hover:bg-green-700 text-white"
              >
                <CheckCircle2 className="h-4 w-4" />
                {accepting ? "Accepting..." : "Accept Quotation"}
              </Button>
            </div>
          )}
        </div>

        {/* T&C + Footer */}
        {quote.terms_conditions && (
          <div className="px-8 py-5 border-t bg-gray-50">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Terms & Conditions</p>
            <p className="text-xs text-gray-500 whitespace-pre-line leading-relaxed">{quote.terms_conditions}</p>
          </div>
        )}
        <div className="px-8 py-3 flex items-center justify-between flex-wrap gap-2 text-xs" style={{background:"#fff5f9",borderTop:"1px solid #ffd6e8",color:"#be185d"}}>
          <p style={{opacity:0.75}}>{companyName}{contactEmail ? ` · ${contactEmail}` : ""}{contactPhone ? ` · ${contactPhone}` : ""}</p>
          {brand?.gst_number && <p style={{opacity:0.6}}>GST: {brand.gst_number}</p>}
        </div>
      </div>
    </div>
  );
}