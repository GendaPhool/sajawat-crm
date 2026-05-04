import { X } from "lucide-react";

/**
 * On mobile: renders as a full-screen overlay page with a close button.
 * On desktop: renders nothing (children are handled by the parent layout).
 */
export default function MobileFullPage({ open, onClose, children }) {
  if (!open) return null;

  return (
    <div className="md:hidden fixed inset-0 z-50 bg-background overflow-y-auto">
      <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-background border-b border-border">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="h-5 w-5" />
          <span>Close</span>
        </button>
      </div>
      <div className="p-0">
        {children}
      </div>
    </div>
  );
}