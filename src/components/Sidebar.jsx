import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, Users, CalendarDays, PartyPopper, Store, Receipt,
  BarChart3, Calendar, X, Flower2, CheckSquare, FileText, UserCheck, Building2,
  ChevronLeft, ChevronRight, ChevronDown, Settings, DatabaseZap, Ticket
} from "lucide-react";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";

const navGroups = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, path: "/" },
      { label: "Calendar", icon: Calendar, path: "/calendar" },
      { label: "To-Do", icon: CheckSquare, path: "/todo" },
    ],
  },
  {
    label: "Sales",
    items: [
      { label: "Leads", icon: Users, path: "/leads" },
      { label: "Customers", icon: UserCheck, path: "/customers" },
      { label: "Meetings", icon: CalendarDays, path: "/meetings" },
      { label: "Quotations", icon: FileText, path: "/quotations" },
    ],
  },
  {
    label: "Events",
    items: [
      { label: "Events", icon: PartyPopper, path: "/events" },
      { label: "RSVP / Guests", icon: Ticket, path: "/rsvp" },
      { label: "Venues", icon: Building2, path: "/venues" },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Vendors", icon: Store, path: "/vendors" },
      { label: "Expenses", icon: Receipt, path: "/expenses" },
      { label: "Finance", icon: BarChart3, path: "/finance" },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Data Manager", icon: DatabaseZap, path: "/data" },
      { label: "Settings", icon: Settings, path: "/settings" },
    ],
  },
];

export default function Sidebar({ open, onClose, collapsed, onToggleCollapse }) {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [brand, setBrand] = useState(null);
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const toggleGroup = (label) => {
    setCollapsedGroups(prev => ({ ...prev, [label]: !prev[label] }));
  };

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
    base44.entities.BrandSettings.list().then(b => b[0] && setBrand(b[0])).catch(() => {});
  }, [location.pathname]);

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  const initials = user?.full_name
    ? user.full_name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()
    : "?";

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-sidebar transition-all duration-300 lg:relative lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
          collapsed ? "lg:w-16" : "lg:w-64",
          "w-64"
        )}
      >
        {/* Logo */}
        <div className={cn("flex h-16 items-center border-b border-sidebar-border shrink-0", collapsed ? "lg:justify-center px-3" : "gap-3 px-5")}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sidebar-primary/20 shrink-0 overflow-hidden">
            {brand?.logo_url
              ? <img src={brand.logo_url} alt="logo" className="h-full w-full object-cover" />
              : <Flower2 className="h-5 w-5 text-sidebar-primary" />}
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
        <nav className={cn("flex-1 overflow-y-auto py-3", collapsed ? "px-2" : "px-3")}>
          {navGroups.map((group) => {
            const isGroupCollapsed = collapsedGroups[group.label];
            return (
              <div key={group.label} className="mb-4">
                {!collapsed && (
                  <button
                    onClick={() => toggleGroup(group.label)}
                    className="w-full flex items-center justify-between px-3 mb-1 group"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40 group-hover:text-sidebar-foreground/70 transition-colors">{group.label}</p>
                    <ChevronDown className={cn("h-3 w-3 text-sidebar-foreground/30 group-hover:text-sidebar-foreground/60 transition-all duration-200", isGroupCollapsed && "-rotate-90")} />
                  </button>
                )}
                {!isGroupCollapsed && (
                  <div className="space-y-0.5">
                    {group.items.map((item) => (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={onClose}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "flex items-center rounded-lg text-sm font-medium transition-all duration-200",
                          collapsed ? "justify-center h-10 w-10 mx-auto" : "gap-3 px-3 py-2",
                          isActive(item.path)
                            ? "bg-sidebar-primary/15 text-sidebar-primary"
                            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                        )}
                      >
                        <item.icon className="h-4 w-4 shrink-0" />
                        {!collapsed && item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* User profile + collapse */}
        <div className="border-t border-sidebar-border px-3 py-3 flex items-center gap-3">
          {/* Profile picture / initials */}
          <div className="h-8 w-8 rounded-full bg-sidebar-primary/30 flex items-center justify-center shrink-0 overflow-hidden">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.full_name} className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs font-bold text-sidebar-primary">{initials}</span>
            )}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-sidebar-foreground truncate">{user?.full_name || "Loading..."}</p>
              <p className="text-[10px] text-sidebar-foreground/50 truncate">{user?.email || ""}</p>
            </div>
          )}
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors shrink-0"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </aside>
    </>
  );
}