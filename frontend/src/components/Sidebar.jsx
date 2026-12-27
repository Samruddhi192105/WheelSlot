import { NavLink } from "react-router-dom";
import {
  ArrowLeftRight,
  CarFront,
  Grid2x2,
  History,
  LayoutDashboard,
  LogOut,
  Settings,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { initials } from "../utils/formatters";
import { WheelSlotLogo } from "./VehicleIcons";

const navGroups = [
  {
    label: "Facility",
    links: [
      { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/layout", label: "Parking Layout", icon: Grid2x2 }
    ]
  },
  {
    label: "Operations",
    links: [
      { to: "/allocate", label: "Slot Allocation", icon: ArrowLeftRight },
      { to: "/vehicles", label: "Vehicle Management", icon: CarFront },
      { to: "/history", label: "Parking History", icon: History }
    ]
  },
  {
    label: "System",
    links: [
      { to: "/settings", label: "Settings", icon: Settings }
    ]
  }
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();

  return (
    <>
      {open && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sb-head">
          <div className="sb-brand">
            <div className="sb-mark">
              <WheelSlotLogo size={18} />
            </div>
            <div className="sb-wordmark">Wheel<span>Slot</span></div>
          </div>
          <button
            className="mobile-only icon-btn"
            style={{ background: "transparent", borderColor: "var(--ink-line)", color: "#b7b3ab" }}
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sb-nav">
          {navGroups.map(group => (
            <div key={group.label}>
              <div className="sb-group-label">{group.label}</div>
              {group.links.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) => `sb-link ${isActive ? "active" : ""}`}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sb-footer">
          <div className="sb-user">
            <div className="sb-avatar">{initials(user?.fullName)}</div>
            <div className="sb-user-meta">
              <strong>{user?.fullName || "Operator"}</strong>
              <span>{user?.role || "USER"}</span>
            </div>
          </div>
          <button className="sb-logout" onClick={logout}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
