import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import GlobalSearch from "./GlobalSearch";
import { base44 } from "@/api/base44Client";
import NotificationBell from "./TopBar/NotificationBell";

export default function TopBar({ onMenuClick }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  return (
    <header className="flex h-16 items-center gap-4 border-b border-border bg-card px-4 md:px-6">
      <button
        className="lg:hidden flex items-center justify-center h-11 w-11 rounded-lg hover:bg-secondary transition-colors"
        onClick={onMenuClick}
      >
        <Menu className="h-6 w-6" />
      </button>

      <div className="hidden md:flex flex-1 max-w-md">
        <GlobalSearch />
      </div>

      <div className="flex-1 md:hidden" />

      <div className="flex items-center gap-3">
        <NotificationBell />

        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-xs font-semibold text-primary">
              {user?.full_name?.charAt(0) || "U"}
            </span>
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium leading-none">{user?.full_name || "User"}</p>
            <p className="text-xs text-muted-foreground capitalize">{user?.role || "team_member"}</p>
          </div>
        </div>
      </div>
    </header>
  );
}