import { cn } from "@/lib/utils";

const statusColors = {
  "New Lead": "bg-blue-100 text-blue-700",
  "Fresh": "bg-sky-100 text-sky-700",
  "Converted to Opportunity": "bg-purple-100 text-purple-700",
  "Converted to Event": "bg-purple-100 text-purple-700",
  "Won": "bg-green-100 text-green-700",
  "Contacted": "bg-cyan-100 text-cyan-700",
  "Meeting Scheduled": "bg-purple-100 text-purple-700",
  "Proposal Sent": "bg-amber-100 text-amber-700",
  "Negotiation": "bg-orange-100 text-orange-700",
  "Converted to Event": "bg-green-100 text-green-700",
  "Lost": "bg-red-100 text-red-700",
  "Planning": "bg-blue-100 text-blue-700",
  "Confirmed": "bg-green-100 text-green-700",
  "In Execution": "bg-amber-100 text-amber-700",
  "Completed": "bg-emerald-100 text-emerald-700",
  "Pending": "bg-yellow-100 text-yellow-700",
  "In Progress": "bg-blue-100 text-blue-700",
  "Paid": "bg-green-100 text-green-700",
  "Partially Paid": "bg-amber-100 text-amber-700",
  "Deposit Pending": "bg-red-100 text-red-700",
  "Part Payment Pending": "bg-orange-100 text-orange-700",
  "Final Payment Pending": "bg-amber-100 text-amber-700",
  "Fully Paid": "bg-emerald-100 text-emerald-700",
  "Scheduled": "bg-blue-100 text-blue-700",
  "Completed - Positive": "bg-green-100 text-green-700",
  "Completed - Needs Follow-up": "bg-amber-100 text-amber-700",
  "Completed - Not Interested": "bg-red-100 text-red-700",
  "Cancelled": "bg-gray-100 text-gray-600",
  "No Show": "bg-red-100 text-red-700",
  "Collection Pending": "bg-red-100 text-red-700",
  "Expense Entry Pending": "bg-amber-100 text-amber-700",
  "Accounting Pending": "bg-orange-100 text-orange-700",
  "Profit Realized": "bg-green-100 text-green-700",
  "Closed": "bg-gray-100 text-gray-600",
  "No Expenses Entered": "bg-red-100 text-red-700",
  "Partially Entered": "bg-amber-100 text-amber-700",
  "Fully Entered": "bg-green-100 text-green-700",
  "Low": "bg-gray-100 text-gray-600",
  "Medium": "bg-blue-100 text-blue-700",
  "High": "bg-orange-100 text-orange-700",
  "Urgent": "bg-red-100 text-red-700",
};

export default function StatusBadge({ status, className }) {
  const colorClass = statusColors[status] || "bg-gray-100 text-gray-600";
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", colorClass, className)}>
      {status}
    </span>
  );
}