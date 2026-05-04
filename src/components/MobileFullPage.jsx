import { X } from "lucide-react";
import { createPortal } from "react-dom";

/**
 * On mobile: renders as a full-screen overlay using a Portal (appended to document.body).
 * This ensures it is never clipped by any parent overflow or stacking context.
 * On desktop (md+): renders nothing — children are shown in the parent side-by-side layout.
 */
export default function MobileFullPage({ open, onClose, children }) {
  if (!open) return null;

  return createPortal(
    <div
      className="md:hidden fixed inset-0 bg-background overflow-y-auto"
      style={{ zIndex: 9999 }}
    >
      {/* Sticky close bar */}
      <div className="sticky top-0 flex items-center justify-between px-4 py-3 bg-background border-b border-border" style={{ zIndex: 10000 }}>
        <span className="font-medium text-sm text-foreground">Details</span>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center justify-center h-9 w-9 rounded-full bg-secondary hover:bg-secondary/80 text-foreground transition-colors"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Content */}
      <div>{children}</div>
    </div>,
    document.body
  );
}