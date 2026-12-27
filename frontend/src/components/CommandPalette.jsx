import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Building2,
  CarFront,
  CircleParking,
  LayoutDashboard,
  MapPinned,
  Search,
  Settings2,
  Truck,
  X
} from "lucide-react";
import { parkingApi } from "../services/parkingApi";

const actions = [
  { to: "/", label: "Overview Command", hint: "Dashboard", icon: LayoutDashboard },
  { to: "/park", label: "Park a vehicle", hint: "Entry", icon: CarFront },
  { to: "/unpark", label: "Release a vehicle", hint: "Exit", icon: Truck },
  { to: "/spaces", label: "Live parking deck", hint: "Slots", icon: CircleParking },
  { to: "/find", label: "Find parking on map", hint: "Map", icon: MapPinned },
  { to: "/lots", label: "Manage parking facilities", hint: "Lots", icon: Building2 },
  { to: "/configure", label: "Capacity studio", hint: "Settings", icon: Settings2 },
  { to: "/vehicles", label: "Browse vehicle register", hint: "Fleet", icon: Activity }
];

export default function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState("");
  const [vehicles, setVehicles] = useState([]);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setTimeout(() => inputRef.current?.focus(), 20);
    parkingApi.getVehicles().then(setVehicles).catch(() => setVehicles([]));
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filteredActions = actions.filter(
    a => !q || a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)
  );
  const matchedVehicles = q
    ? vehicles.filter(v => v.licensePlate?.toLowerCase().includes(q)).slice(0, 5)
    : [];

  function go(path) {
    navigate(path);
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card cmd-card" onClick={e => e.stopPropagation()}>
        <div className="cmd-input-row">
          <Search size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Jump to a page or search a license plate…"
            onKeyDown={e => {
              if (e.key === "Escape") onClose();
              if (e.key === "Enter" && filteredActions.length) go(filteredActions[0].to);
            }}
          />
          <button className="icon-button" style={{ width: 30, height: 30 }} onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="cmd-list">
          {matchedVehicles.length > 0 && (
            <>
              <div className="cmd-group-label">MATCHING VEHICLES</div>
              {matchedVehicles.map(v => (
                <button
                  key={v.licensePlate}
                  className="cmd-item"
                  onClick={() => go(v.parkedInSpaceId ? `/unpark?plate=${encodeURIComponent(v.licensePlate)}` : `/vehicles?q=${encodeURIComponent(v.licensePlate)}`)}
                >
                  <CarFront size={16} />
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>{v.licensePlate}</span>
                  <span className="cmd-item-sub">
                    {v.parkedInSpaceId ? "Parked · Release →" : `${v.wheelCount}W · History`}
                  </span>
                </button>
              ))}
            </>
          )}

          <div className="cmd-group-label">NAVIGATION</div>
          {filteredActions.map(({ to, label, hint, icon: Icon }) => (
            <button key={to} className="cmd-item" onClick={() => go(to)}>
              <Icon size={16} />
              <span>{label}</span>
              <span className="cmd-item-sub">{hint}</span>
            </button>
          ))}

          {!filteredActions.length && !matchedVehicles.length && (
            <div className="loading-line">No matches for "{query}"</div>
          )}
        </div>
      </div>
    </div>
  );
}
