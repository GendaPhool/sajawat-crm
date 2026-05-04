import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Users, CalendarDays, PartyPopper, Store, Receipt,
  BarChart3, Calendar, X, Flower2, CheckSquare, FileText, UserCheck, Building2, ChevronLeft, ChevronRight, Settings, DatabaseZap
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/" },
  { label: "Leads", icon: Users, path: "/leads" },
  { label: "Customers", icon: UserCheck, path: "/customers" },
  { label: "Meetings", icon: CalendarDays, path: "/meetings" },
  { label: "Events", icon: PartyPopper, path: "/events" },
  { label: "Venues", icon: Building2, path: "/venues" },
  { label: "Vendors", icon: Store, path: "/vendors" },
  { label: "Expenses", icon: Receipt, path: "/expenses" },
  { label: "Finance", icon: BarChart3, path: "/finance" },
  { label: "Calendar", icon: Calendar, path: "/calendar" },
  { label: "To-Do", icon: CheckSquare, path: "/todo" },
  { label: "Quotations", icon: FileText, path: "/quotations" },
  { label: "Data Manager", icon: DatabaseZap, path: "/data" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

export default function Sidebar({ open, onClose, collapsed, onToggleCollapse }) {
  const location = useLocation();

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-sidebar transition-all duration-300 lg:relative lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
          collapsed ? "lg:w-16" : "lg:w-64",
          "w-64"
        )}
      >
        {/* Logo */}
        <div className={cn("flex h-16 items-center border-b border-sidebar-border", collapsed ? "lg:justify-center px-3" : "gap-3 px-5")}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sidebar-primary/20 shrink-0">
            <Flower2 className="h-5 w-5 text-sidebar-primary" />
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <h1 className="text-sm font-semibold text-sidebar-foreground truncate">Sajawat</h1>
              <p className="text-[10px] text-sidebar-foreground/60 truncate">by Genda Phool</p>
            </div>
          )}
          <button onClick={onClose} className="lg:hidden text-sidebar-foreground/60 hover:text-sidebar-foreground ml-auto">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className={cn("flex-1 overflow-y-auto py-4 space-y-1", collapsed ? "px-2" : "px-3")}>
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={onClose}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center rounded-lg text-sm font-medium transition-all duration-200",
                collapsed ? "justify-center h-10 w-10 mx-auto" : "gap-3 px-3 py-2.5",
                isActive(item.path)
                  ? "bg-sidebar-primary/15 text-sidebar-primary"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="h-4.5 w-4.5 shrink-0" />
              {!collapsed && item.label}
            </Link>
          ))}
        </nav>

        {/* Footer / Collapse toggle */}
        <div className="border-t border-sidebar-border px-3 py-3 flex items-center justify-between">
          {!collapsed && <p className="text-[10px] text-sidebar-foreground/40">© 2026 Sajawat</p>}
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors ml-auto"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </aside>
    </>
  );
}