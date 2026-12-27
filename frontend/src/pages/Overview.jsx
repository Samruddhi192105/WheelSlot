import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowLeftRight, Grid2x2, MapPin, RefreshCw } from "lucide-react";
import WheelMechanismSvg from "../components/WheelMechanismSvg";
import { WheelIcon } from "../components/VehicleIcons";
import { formatDateTime, getSlotStatus, getWheelMeta, pct } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

export default function Overview({ onToast, refreshKey }) {
  const [lots, setLots] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeWheel, setActiveWheel] = useState(4);
  const [lotId, setLotId] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [lotData, spaceData, sessionData] = await Promise.all([
        parkingApi.getParkingLots(),
        parkingApi.getSpaces(),
        parkingApi.getSessions()
      ]);
      setLots(lotData);
      setSpaces(spaceData);
      setSessions(sessionData);
      setLotId(prev => (prev === "ALL" || lotData.some(l => l.id === prev) ? prev : "ALL"));
    } catch (err) {
      setError(err.message);
      onToast?.({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [refreshKey]);

  const scopedSpaces = useMemo(
    () => (lotId === "ALL" ? spaces : spaces.filter(s => s.parkingLotId === lotId)),
    [spaces, lotId]
  );

  const counts = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let reserved = 0;
    scopedSpaces.forEach(s => {
      const st = getSlotStatus(s);
      if (st === "occupied") occupied++;
      else if (st === "reserved") reserved++;
      else available++;
    });
    return { total: scopedSpaces.length, available, occupied, reserved };
  }, [scopedSpaces]);

  const zoneStats = useMemo(() => {
    const out = {};
    [2, 3, 4].forEach(w => {
      const group = scopedSpaces.filter(s => Number(s.wheelCategory) === w);
      const occupied = group.filter(s => getSlotStatus(s) === "occupied").length;
      const reserved = group.filter(s => getSlotStatus(s) === "reserved").length;
      const available = group.length - occupied - reserved;
      out[w] = { total: group.length, occupied, reserved, available };
    });
    return out;
  }, [scopedSpaces]);

  const activeSessions = sessions.filter(s => s.status === "ACTIVE");

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-header-kicker">Facility Briefing</div>
          <h2>Operations Overview</h2>
          <p>Real-time bay availability, wheel-zone utilization, and active parking sessions.</p>
        </div>
        <div className="page-header-actions">
          <Link to="/layout" className="btn btn-outline">
            <Grid2x2 size={15} /> Open Layout
          </Link>
          <Link to="/allocate" className="btn btn-primary">
            <ArrowLeftRight size={15} /> Allocate Slot
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
          <button className="btn btn-outline btn-sm" onClick={load} style={{ marginLeft: "auto" }}>
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      )}

      {lots.length > 1 && (
        <div className="filter-group">
          <button className={`tag-btn ${lotId === "ALL" ? "active" : ""}`} onClick={() => setLotId("ALL")}>
            All Facilities <span className="tag-count">{spaces.length}</span>
          </button>
          {lots.map(l => (
            <button
              key={l.id}
              className={`tag-btn ${lotId === l.id ? "active" : ""}`}
              onClick={() => setLotId(l.id)}
            >
              {l.name} <span className="tag-count">{l.availableSpaces}/{l.totalSpaces}</span>
            </button>
          ))}
        </div>
      )}

      <section className="telemetry-bar" aria-label="Facility totals">
        <div className="telemetry-cell">
          <div className="telemetry-label">Total Capacity <span>BAYS</span></div>
          <div className="telemetry-value">{loading ? "—" : counts.total}</div>
          <div className="telemetry-note">{lots.filter(l => l.active).length} active {lots.filter(l => l.active).length === 1 ? "facility" : "facilities"}</div>
        </div>
        <div className="telemetry-cell">
          <div className="telemetry-label">Available <span>{pct(counts.available, counts.total)}%</span></div>
          <div className="telemetry-value open">{loading ? "—" : counts.available}</div>
          <div className="telemetry-note">Ready for allocation</div>
        </div>
        <div className="telemetry-cell">
          <div className="telemetry-label">Occupied <span>{pct(counts.occupied, counts.total)}%</span></div>
          <div className="telemetry-value">{loading ? "—" : counts.occupied}</div>
          <div className="telemetry-note">{activeSessions.length} active session{activeSessions.length === 1 ? "" : "s"}</div>
        </div>
        <div className="telemetry-cell">
          <div className="telemetry-label">Reserved <span>LOCKED</span></div>
          <div className="telemetry-value reserved">{loading ? "—" : counts.reserved}</div>
          <div className="telemetry-note">Held from auto-assign</div>
        </div>
      </section>

      <div className="overview-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Wheel-Based Mechanism</h3>
              <p>Select a wheel category to index the rotary deck to the loading dock.</p>
            </div>
            <Link to={`/layout?wheels=${activeWheel}`} className="btn btn-outline btn-sm">
              Inspect Zone <ArrowRight size={13} />
            </Link>
          </div>
          <div className="wheel-panel-body">
            <WheelMechanismSvg
              activeCategory={activeWheel}
              zoneStats={zoneStats}
              onSelectCategory={setActiveWheel}
            />
            <div className="wheel-zones">
              {[2, 3, 4].map(w => {
                const meta = getWheelMeta(w);
                const st = zoneStats[w] || { total: 0, available: 0, occupied: 0, reserved: 0 };
                return (
                  <button
                    key={w}
                    type="button"
                    className={`zone-row ${activeWheel === w ? "active" : ""}`}
                    onClick={() => setActiveWheel(w)}
                  >
                    <div className="zone-row-top">
                      <div className="zone-row-title">
                        <span className="zone-code">{meta.prefix}</span>
                        <WheelIcon wheels={w} size={15} />
                        <span>{meta.label}</span>
                      </div>
                      <div className="zone-counts">
                        <strong>{st.available}</strong> / {st.total} open
                      </div>
                    </div>
                    <div className="zone-bar">
                      <div className="zone-bar-occ" style={{ width: `${pct(st.occupied, st.total)}%` }} />
                      <div className="zone-bar-res" style={{ width: `${pct(st.reserved, st.total)}%` }} />
                      <div className="zone-bar-open" style={{ width: `${pct(st.available, st.total)}%` }} />
                    </div>
                    <div style={{ display: "flex", gap: 12, fontSize: 11, color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                      <span>OCC {st.occupied}</span>
                      <span>RES {st.reserved}</span>
                      <span>OPEN {st.available}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Active Sessions</h3>
              <p>Vehicles currently occupying bays.</p>
            </div>
            <Link to="/history" className="btn btn-outline btn-sm">
              History <ArrowRight size={13} />
            </Link>
          </div>
          {loading ? (
            <div className="empty-state">Loading sessions…</div>
          ) : activeSessions.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Plate</th>
                    <th>Bay</th>
                    <th>Entered</th>
                  </tr>
                </thead>
                <tbody>
                  {activeSessions.slice(0, 7).map(s => (
                    <tr key={s.id}>
                      <td><span className="plate-tag">{s.licensePlate}</span></td>
                      <td className="mono">{s.slotNumber}</td>
                      <td className="mono" style={{ color: "var(--text-secondary)" }}>
                        {formatDateTime(s.entryTime)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <strong>No active sessions</strong>
              <span>All parking bays are currently clear of vehicles.</span>
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Registered Facilities</h3>
            <p>Active WheelSlot locations connected to PostgreSQL.</p>
          </div>
          <Link to="/settings?tab=facilities" className="btn btn-outline btn-sm">
            Manage Facilities
          </Link>
        </div>
        {lots.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Facility</th>
                  <th>Address</th>
                  <th>Open / Total</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {lots.map(lot => (
                  <tr key={lot.id}>
                    <td style={{ fontWeight: 600, color: "var(--ink-900)" }}>{lot.name}</td>
                    <td>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <MapPin size={13} style={{ color: "var(--text-muted)" }} />
                        {lot.address}{lot.city ? `, ${lot.city}` : ""}
                      </span>
                    </td>
                    <td className="mono">
                      <strong style={{ color: "var(--open)" }}>{lot.availableSpaces}</strong> / {lot.totalSpaces}
                    </td>
                    <td>
                      <span className={`status-badge ${lot.active ? "available" : "reserved"}`}>
                        <i className="status-dot" />
                        {lot.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Link to={`/layout?lotId=${encodeURIComponent(lot.id)}`} className="btn btn-outline btn-sm">
                        View Layout
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <strong>No facilities configured</strong>
            <span>Administrators can create parking facilities in Settings.</span>
          </div>
        )}
      </section>
    </div>
  );
}
