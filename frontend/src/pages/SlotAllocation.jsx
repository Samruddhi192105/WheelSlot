import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftRight, CheckCircle2, Search } from "lucide-react";
import { WheelIcon } from "../components/VehicleIcons";
import { getSlotStatus, getWheelMeta } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

export default function SlotAllocation({ onToast, onChanged, refreshKey }) {
  const [lots, setLots] = useState([]);
  const [lotId, setLotId] = useState("");
  const [spaces, setSpaces] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [wheels, setWheels] = useState("4");
  const [plate, setPlate] = useState("");
  const [preferredSpaceId, setPreferredSpaceId] = useState("");
  const [releasePlate, setReleasePlate] = useState("");
  const [releaseSearch, setReleaseSearch] = useState("");
  const [lastReceipt, setLastReceipt] = useState(null);
  const [busyAlloc, setBusyAlloc] = useState(false);
  const [busyRelease, setBusyRelease] = useState(false);

  async function loadAll() {
    try {
      const [lotData, vehicleData] = await Promise.all([
        parkingApi.getParkingLots(),
        parkingApi.getVehicles()
      ]);
      const activeLots = lotData.filter(l => l.active);
      setLots(activeLots);
      setVehicles(vehicleData);
      setLotId(prev => (activeLots.some(l => l.id === prev) ? prev : activeLots[0]?.id || ""));
    } catch (e) {
      onToast?.({ type: "error", message: e.message });
    }
  }

  useEffect(() => {
    loadAll();
  }, [refreshKey]);

  useEffect(() => {
    if (!lotId) {
      setSpaces([]);
      return;
    }
    parkingApi.getLotSpaces(lotId).then(setSpaces).catch(() => setSpaces([]));
  }, [lotId, refreshKey]);

  const openByWheel = useMemo(() => {
    const out = { 2: [], 3: [], 4: [] };
    spaces.forEach(s => {
      if (getSlotStatus(s) === "available" && out[s.wheelCategory]) {
        out[s.wheelCategory].push(s);
      }
    });
    return out;
  }, [spaces]);

  const matchingRegistered = useMemo(
    () => vehicles.filter(v => !v.parkedInSpaceId && Number(v.wheelCount) === Number(wheels)),
    [vehicles, wheels]
  );

  const parkedVehicles = useMemo(() => {
    const q = releaseSearch.trim().toLowerCase();
    return vehicles
      .filter(v => v.parkedInSpaceId)
      .filter(v => {
        if (!q) return true;
        return (
          v.licensePlate.toLowerCase().includes(q) ||
          v.slotNumber?.toLowerCase().includes(q) ||
          v.parkingLotName?.toLowerCase().includes(q)
        );
      });
  }, [vehicles, releaseSearch]);

  async function handleAllocate(e) {
    e.preventDefault();
    const cleaned = plate.trim().toUpperCase();
    if (!cleaned) return onToast({ type: "error", message: "Enter a license plate." });
    if (!lotId) return onToast({ type: "error", message: "Select an active parking facility." });
    setBusyAlloc(true);
    try {
      const result = await parkingApi.parkVehicle({
        licensePlate: cleaned,
        wheelCount: Number(wheels),
        parkingLotId: lotId,
        preferredSpaceId: preferredSpaceId || null
      });
      setLastReceipt(result);
      onToast({ type: "success", message: `${result.licensePlate} assigned to ${result.slotNumber}.` });
      setPlate("");
      setPreferredSpaceId("");
      onChanged?.();
      await loadAll();
      setSpaces(await parkingApi.getLotSpaces(lotId));
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusyAlloc(false);
    }
  }

  async function handleRelease(targetPlate) {
    const cleaned = (targetPlate || "").trim().toUpperCase();
    if (!cleaned) return onToast({ type: "error", message: "Enter a license plate to release." });
    setBusyRelease(true);
    try {
      await parkingApi.unparkVehicle({ licensePlate: cleaned });
      onToast({ type: "success", message: `${cleaned} released successfully.` });
      if (cleaned === releasePlate.trim().toUpperCase()) setReleasePlate("");
      onChanged?.();
      await loadAll();
      if (lotId) setSpaces(await parkingApi.getLotSpaces(lotId));
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusyRelease(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-header-kicker">Entry & Exit Control</div>
          <h2>Slot Allocation</h2>
          <p>Assign vehicles automatically or to a specific bay, and release occupied slots.</p>
        </div>
        <Link to="/layout" className="btn btn-outline">
          Inspect Floor Layout
        </Link>
      </div>

      {lastReceipt && (
        <div className="receipt-box">
          <div>
            <span>ALLOCATION CONFIRMED · {lastReceipt.parkingLotName}</span>
            <strong>{lastReceipt.slotNumber}</strong>
            <div style={{ marginTop: 4 }}>
              <span className="plate-tag">{lastReceipt.licensePlate}</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Link to={`/layout?lotId=${encodeURIComponent(lastReceipt.parkingLotId)}`} className="btn btn-dark btn-sm">
              View Bay
            </Link>
            <button className="btn btn-outline btn-sm" onClick={() => setLastReceipt(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="dual-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Allocate Slot</h3>
              <p>Assign a vehicle to an available wheel-matched bay.</p>
            </div>
          </div>
          <form onSubmit={handleAllocate} className="panel-pad" style={{ display: "grid", gap: 15 }}>
            <div className="field">
              <label htmlFor="alloc-lot">Parking Facility</label>
              <select
                id="alloc-lot"
                className="select"
                value={lotId}
                onChange={e => {
                  setLotId(e.target.value);
                  setPreferredSpaceId("");
                }}
              >
                <option value="">Select active facility</option>
                {lots.map(l => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.availableSpaces} open / {l.totalSpaces} total)
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Wheel Category</label>
              <div className="cat-picker">
                {[2, 3, 4].map(w => {
                  const meta = getWheelMeta(w);
                  const openCount = openByWheel[w]?.length || 0;
                  return (
                    <button
                      type="button"
                      key={w}
                      className={`cat-option ${Number(wheels) === w ? "active" : ""}`}
                      onClick={() => {
                        setWheels(String(w));
                        setPreferredSpaceId("");
                      }}
                    >
                      <WheelIcon wheels={w} size={17} />
                      <strong>{meta.code} · {meta.label.split("-")[0]}</strong>
                      <small className={openCount === 0 ? "full" : ""}>
                        {openCount} open
                      </small>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field">
              <label htmlFor="alloc-plate">License Plate</label>
              <input
                id="alloc-plate"
                className="input input-mono"
                placeholder="e.g. MH12AB1234"
                maxLength={20}
                value={plate}
                onChange={e => setPlate(e.target.value.toUpperCase())}
              />
              {matchingRegistered.length > 0 && (
                <div className="filter-group" style={{ marginTop: 4 }}>
                  {matchingRegistered.slice(0, 6).map(v => (
                    <button
                      key={v.licensePlate}
                      type="button"
                      className="tag-btn"
                      onClick={() => setPlate(v.licensePlate)}
                    >
                      {v.licensePlate}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="field">
              <label htmlFor="alloc-slot">Slot Assignment (Optional)</label>
              <select
                id="alloc-slot"
                className="select"
                value={preferredSpaceId}
                onChange={e => setPreferredSpaceId(e.target.value)}
              >
                <option value="">Auto-assign lowest available bay</option>
                {(openByWheel[Number(wheels)] || []).map(s => (
                  <option key={s.id} value={s.id}>{s.slotNumber}</option>
                ))}
              </select>
            </div>

            <button className="btn btn-primary btn-lg" disabled={busyAlloc || !lots.length}>
              <CheckCircle2 size={16} />
              {busyAlloc ? "Allocating…" : "Confirm Allocation"}
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Release Slot</h3>
              <p>Free an occupied bay and complete the active session.</p>
            </div>
          </div>
          <div className="panel-pad" style={{ display: "grid", gap: 15 }}>
            <form
              onSubmit={e => {
                e.preventDefault();
                handleRelease(releasePlate);
              }}
              style={{ display: "flex", gap: 8 }}
            >
              <input
                className="input input-mono"
                placeholder="Enter plate to release"
                maxLength={20}
                value={releasePlate}
                onChange={e => setReleasePlate(e.target.value.toUpperCase())}
              />
              <button className="btn btn-dark" disabled={busyRelease}>
                <ArrowLeftRight size={15} /> Release
              </button>
            </form>

            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14, display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                  ACTIVE PARKED ({parkedVehicles.length})
                </span>
                <div className="search-input-wrap" style={{ width: 200 }}>
                  <Search size={14} />
                  <input
                    className="input"
                    placeholder="Filter…"
                    value={releaseSearch}
                    onChange={e => setReleaseSearch(e.target.value)}
                  />
                </div>
              </div>

              {parkedVehicles.length ? (
                <div className="release-list">
                  {parkedVehicles.map(v => (
                    <div className="release-item" key={v.licensePlate}>
                      <div>
                        <span className="plate-tag">{v.licensePlate}</span>
                        <small>
                          {v.slotNumber || "—"} · {v.parkingLotName || "Facility"} · {getWheelMeta(v.wheelCount).code}
                        </small>
                      </div>
                      <button
                        className="btn btn-outline btn-sm"
                        disabled={busyRelease}
                        onClick={() => handleRelease(v.licensePlate)}
                      >
                        Release
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state" style={{ padding: "24px 12px" }}>
                  <strong>No vehicles parked</strong>
                  <span>Active parked vehicles under your access scope will appear here.</span>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
