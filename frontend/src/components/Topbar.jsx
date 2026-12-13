import { Bell, Menu, RefreshCw } from "lucide-react";

export default function Topbar({ title, subtitle, onMenu, onRefresh, refreshing }) {
  return (
    <header className="topbar">
      <button className="icon-button mobile-menu" onClick={onMenu} aria-label="Open menu"><Menu size={20}/></button>
      <div className="topbar-heading"><h1>{title}</h1><p>{subtitle}</p></div>
      <div className="topbar-actions">
        <span className="live-label"><i /> SYSTEM READY</span>
        <button className="icon-button" onClick={onRefresh} title="Refresh data" aria-label="Refresh data">
          <RefreshCw size={17} className={refreshing ? "spin" : ""}/>
        </button>
        <div className="avatar">WS</div>
      </div>
    </header>
  );
}