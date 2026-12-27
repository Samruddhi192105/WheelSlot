import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  CarFront,
  CheckCircle2,
  CircleParking,
  Gauge,
  MapPinned,
  RefreshCw,
  TrendingUp,
  Truck
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import StatCard from "../components/StatCard";
import ParkingGrid from "../components/ParkingGrid";
import SlotModal from "../components/SlotModal";
import LicensePlate from "../components/LicensePlate";
import { WheelCategoryIcon } from "../components/VehicleIcons";
import { getWheelMeta, isSpaceOccupied, pct } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

const RING_R = 72;
const RING_C = 2 * Math.PI * RING_R;

export default function Dashboard({ onToast, onChanged, refreshKey }) {
  const [spaces, setSpaces] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [lots, setLots] = useState([]);
  const [lotFilter, setLotFilter] = useState("ALL");
  const [selectedSpace, setSelectedSpace] = useState(null);
  const [releasing, setReleasing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [spaceData, vehicleData, lotData] = await Promise.all([
        parkingApi.getSpaces(),
        parkingApi.getVehicles(),
        parkingApi.getParkingLots()
      ]);
      setSpaces(spaceData);
      setVehicles(vehicleData);
      setLots(lotData);
      setLotFilter(prev =>
        prev === "ALL" || lotData.some(l => l.id === prev) ? prev : "ALL"
      );
    } catch (e) {
      setError(e.message);
      onToast?.({ type: "error", message: e.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [refreshKey]);

  const scopedSpaces = useMemo(
    () => (lotFilter === "ALL" ? spaces : spaces.filter(s => s.parkingLotId === lotFilter)),
    [spaces, lotFilter]
  );

  const spaceById = useMemo(() => {
    const map = new Map();
    spaces.forEach(s => map.set(s.id, s));
    return map;
  }, [spaces]);

  const occupied = scopedSpaces.filter(isSpaceOccupied).length;
  const total = scopedSpaces.length;
  const available = Math.max(0, total - occupied);
  const rate = pct(occupied, total);
  const dashOffset = RING_C - (rate / 100) * RING_C;

  const categoryRows = [2, 3, 4].map(w => {
    const group = scopedSpaces.filter(s => Number(s.wheelCategory) === w);
    const open = group.filter(s => !isSpaceOccupied(s)).length;
    return { wheels: w, total: group.length, open, occupied: group.length - open };
  });

  const activeLotsCount = lots.filter(l => l.active).length;

  async function handleRelease(plate) {
    if (!plate) return;
    setReleasing(true);
    try {
      await parkingApi.unparkVehicle({ licensePlate: plate });
      onToast({ type: "success", message: `${plate} released successfully.` });
      setSelectedSpace(null);
      onChanged?.();
      await load();
    } catch (e) {
      onToast({ type: "error", message: e.message });
    } finally {
      setReleasing(false);
    }
  }

  function handleParkHere(space) {
    const params = new URLSearchParams();
    if (space.parkingLotId) params.set("lotId", space.parkingLotId);
    params.set("wheels", String(space.wheelCategory));
    setSelectedSpace(null);
    navigate(`/park?${params.toString()}`);
  }

  return (
    <div className="page-stack">
      <section className="hero-banner">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            LIVE PARKING COMMAND
          </div>
          <h2>
            Every bay, <em>in real time.</em>
          </h2>
          <p>
            Track {lots.length || "all"} {lots.length === 1 ? "facility" : "facilities"}
            {lots.length > 0 ? ` (${activeLotsCount} active)` : ""}, assign wheel-matched slots
            instantly, and release vehicles in one click.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/park" className="button button-primary">
            <CarFront size={16} /> Park vehicle
          </Link>
          <Link to="/unpark" className="button button-secondary">
            <Truck size={16} /> Release vehicle
          </Link>
          <Link to="/find" className="button button-cyan">
            <MapPinned size={16} /> Explore map
          </Link>
        </div>
      </section>

      {error && (
        <div className="inline-alert">
          <strong>Could not load live data.</strong>
          <span>{error}</span>
          <button className="button button-secondary button-small" onClick={load} style={{ marginLeft: "auto" }}>
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      )}

      {lots.length > 1 && (
        <div className="filter-pills">
          <button
            className={`filter-pill ${lotFilter === "ALL" ? "active" : ""}`}
            onClick={() => setLotFilter("ALL")}
          >
            All facilities <span className="pill-count">{spaces.length}</span>
          </button>
          {lots.map(lot => (
            <button
              key={lot.id}
              className={`filter-pill ${lotFilter === lot.id ? "active" : ""}`}
              onClick={() => setLotFilter(lot.id)}
            >
              {lot.name} <span className="pill-count">{lot.availableSpaces}/{lot.totalSpaces}</span>
            </button>
          ))}
        </div>
      )}

      <section className="stats-grid">
        <StatCard
          label="TOTAL CAPACITY"
          value={loading ? "—" : total}
          detail={`${lots.length} configured ${lots.length === 1 ? "facility" : "facilities"}`}
          icon={CircleParking}
          tone="cyan"
          trend={lotFilter === "ALL" ? "ALL" : "SCOPED"}
          progress={100}
        />
        <StatCard
          label="AVAILABLE BAYS"
          value={loading ? "—" : available}
          detail="Ready for immediate entry"
          icon={CheckCircle2}
          tone="lime"
          trend={total ? `${pct(available, total)}%` : "0%"}
          progress={pct(available, total)}
        />
        <StatCard
          label="OCCUPIED BAYS"
          value={loading ? "—" : occupied}
          detail="Currently parked vehicles"
          icon={CarFront}
          tone="amber"
          trend={total ? `${rate}%` : "0%"}
          progress={rate}
        />
        <StatCard
          label="VEHICLE REGISTER"
          value={loading ? "—" : vehicles.length}
          detail={`${vehicles.filter(v => v.parkedInSpaceId).length} active on deck`}
          icon={Gauge}
          tone="violet"
          trend="LIVE"
          progress={pct(vehicles.filter(v => v.parkedInSpaceId).length, vehicles.length || 1)}
        />
      </section>

      <section className="dashboard-columns">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">UTILIZATION</div>
              <h3>
                <Activity size={17} /> Live occupancy ring
              </h3>
            </div>
            <span className={`subtle-chip ${rate >= 85 ? "amber" : ""}`}>
              {rate >= 85 ? "HIGH LOAD" : rate >= 50 ? "MODERATE" : "HEALTHY"}
            </span>
          </div>

          <div className="occupancy-main">
            <div className="occupancy-svg-wrap">
              <svg viewBox="0 0 180 180" className="occupancy-svg">
                <defs>
                  <linearGradient id="wsRingGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={rate >= 85 ? "#ff9a3c" : "#b9ff38"} />
                    <stop offset="100%" stopColor={rate >= 85 ? "#ff5d73" : "#38e8ff"} />
                  </linearGradient>
                </defs>
                <circle
                  cx="90"
                  cy="90"
                  r={RING_R}
                  fill="none"
                  stroke="rgba(148,163,184,0.12)"
                  strokeWidth="13"
                />
                <circle
                  cx="90"
                  cy="90"
                  r={RING_R}
                  fill="none"
                  stroke="url(#wsRingGrad)"
                  strokeWidth="13"
                  strokeLinecap="round"
                  strokeDasharray={RING_C}
                  strokeDashoffset={loading ? RING_C : dashOffset}
                  style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1)" }}
                />
              </svg>
              <div className="occupancy-center">
                <strong>{loading ? "—" : `${rate}%`}</strong>
                <span>OCCUPIED</span>
              </div>
            </div>

            <div className="occupancy-legend">
              <div className="legend-row">
                <i className="legend-dot lime-dot" />
                <span>Available</span>
                <b>{loading ? "—" : available}</b>
              </div>
              <div className="legend-row">
                <i className="legend-dot amber-dot" />
                <span>Occupied</span>
                <b>{loading ? "—" : occupied}</b>
              </div>
              <div className="legend-row">
                <i className="legend-dot muted-dot" />
                <span>Total bays</span>
                <b>{loading ? "—" : total}</b>
              </div>
            </div>
          </div>

          <div className="panel-footnote">
            <span>
              <TrendingUp size={14} /> Click any bay below to inspect, park, or release instantly.
            </span>
            <button className="button button-secondary button-small" onClick={load} disabled={loading}>
              <RefreshCw size={13} className={loading ? "spin" : ""} /> Refresh
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">WHEEL CATEGORIES</div>
              <h3>Capacity breakdown</h3>
            </div>
            <Link className="text-link" to="/configure">
              Tune <ArrowRight size={14} />
            </Link>
          </div>

          <div className="category-list">
            {categoryRows.map(row => {
              const meta = getWheelMeta(row.wheels);
              const openPct = pct(row.open, row.total);
              return (
                <div className="category-card" key={row.wheels}>
                  <div className="category-card-top">
                    <div className={`category-badge ${meta.accentClass}`}>
                      <WheelCategoryIcon wheels={row.wheels} size={19} />
                    </div>
                    <div className="category-meta">
                      <strong>{meta.label}</strong>
                      <span>{row.occupied} occupied · {meta.desc}</span>
                    </div>
                    <div className="category-nums">
                      <strong>{loading ? "—" : row.open}</strong>
                      <span> / {loading ? "—" : row.total}</span>
                    </div>
                  </div>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${meta.barClass}`}
                      style={{ width: `${loading ? 0 : openPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">INTERACTIVE DECK</div>
            <h3>Live bay availability</h3>
            <p className="panel-description">
              Select an open bay to park or an occupied bay to inspect & release.
            </p>
          </div>
          <Link className="button button-secondary button-small" to="/spaces">
            Open full deck <ArrowRight size={14} />
          </Link>
        </div>
        {loading ? (
          <div className="loading-line">Loading parking bays…</div>
        ) : (
          <ParkingGrid
            spaces={scopedSpaces}
            compact
            showLotName={lotFilter === "ALL" && lots.length > 1}
            onSelectSpace={setSelectedSpace}
          />
        )}
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">FLEET ACTIVITY</div>
            <h3>Registered vehicles</h3>
          </div>
          <Link className="text-link" to="/vehicles">
            View register <ArrowRight size={14} />
          </Link>
        </div>
        {loading ? (
          <div className="loading-line">Loading vehicles…</div>
        ) : vehicles.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>REGISTRATION</th>
                  <th>CATEGORY</th>
                  <th>ASSIGNED BAY</th>
                  <th>FACILITY</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.slice(0, 6).map(v => {
                  const bay = v.parkedInSpaceId ? spaceById.get(v.parkedInSpaceId) : null;
                  const meta = getWheelMeta(v.wheelCount);
                  return (
                    <tr key={v.licensePlate}>
                      <td><LicensePlate plate={v.licensePlate} size="sm" /></td>
                      <td>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <WheelCategoryIcon wheels={v.wheelCount} size={15} />
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td className="mono-cell">{bay?.slotNumber || (v.parkedInSpaceId ? v.parkedInSpaceId.slice(0, 8) : "—")}</td>
                      <td>{bay?.parkingLotName || "—"}</td>
                      <td>
                        <span className={`status-tag ${v.parkedInSpaceId ? "status-occupied" : "status-vacant"}`}>
                          {v.parkedInSpaceId ? "PARKED" : "EXITED"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state compact-empty">
            <CarFront size={22} />
            <span>No vehicles registered yet — park your first vehicle to see live activity.</span>
          </div>
        )}
      </section>

      <SlotModal
        space={selectedSpace}
        onClose={() => setSelectedSpace(null)}
        onRelease={handleRelease}
        onParkHere={handleParkHere}
        busy={releasing}
      />
    </div>
  );
}
