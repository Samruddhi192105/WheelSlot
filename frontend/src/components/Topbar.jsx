import { Menu, RefreshCw } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Topbar({ title, code, onMenu, onRefresh, refreshing, online }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn mobile-only" onClick={onMenu} aria-label="Open menu">
          <Menu size={17} />
        </button>
        <div className="topbar-title-block">
          <h1>{title}</h1>
          <span>{code}</span>
        </div>
      </div>

      <div className="topbar-right">
        <span className={`sys-indicator ${online ? "" : "offline"}`}>
          <i /> {online ? "SYSTEM ONLINE" : "BACKEND OFFLINE"}
        </span>
        <span className={`role-chip ${isAdmin ? "admin" : ""}`}>
          {user?.role || "USER"}
        </span>
        <button className="icon-btn" onClick={onRefresh} title="Refresh data" aria-label="Refresh data">
          <RefreshCw size={15} className={refreshing ? "spin" : ""} />
        </button>
      </div>
    </header>
  );
}
