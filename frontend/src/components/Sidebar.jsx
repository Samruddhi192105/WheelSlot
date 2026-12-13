import { NavLink } from "react-router-dom";
import { Activity, Building2, CarFront, CircleParking, LayoutDashboard, MapPinned, Settings2, Truck, X } from "lucide-react";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/lots", label: "Parking facilities", icon: Building2 },
  { to: "/find", label: "Find parking", icon: MapPinned },
  { to: "/spaces", label: "Parking spaces", icon: CircleParking },
  { to: "/park", label: "Park a vehicle", icon: CarFront },
  { to: "/unpark", label: "Release vehicle", icon: Truck },
  { to: "/configure", label: "Configuration", icon: Settings2 },
  { to: "/vehicles", label: "Vehicles", icon: Activity }
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && <button className="sidebar-backdrop" aria-label="Close menu" onClick={onClose} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><CircleParking size={23} strokeWidth={2.3} /></div>
          <div><div className="brand-name">wheel<span>slot</span></div><div className="brand-caption">PARKING OPERATIONS</div></div>
          <button className="mobile-close" onClick={onClose} aria-label="Close menu"><X size={18}/></button>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="nav-list">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose} className={({isActive}) => `nav-link ${isActive ? "active" : ""}`}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="system-card">
            <div className="system-dot" />
            <div><strong>Local system</strong><span>API connection on demand</span></div>
          </div>
          <div className="sidebar-foot">WHEELSLOT <span>•</span> v1.0</div>
        </div>
      </aside>
    </>
  );
}