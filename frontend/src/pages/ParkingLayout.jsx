import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeftRight, Disc, Grid2x2, Lock, Unlock, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import WheelMechanismSvg from "../components/WheelMechanismSvg";
import { WheelIcon } from "../components/VehicleIcons";
import { formatDateTime, formatDuration, getSlotStatus, getWheelMeta } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

export default function ParkingLayout({ onToast, onChanged, refreshKey }) {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [lots, setLots] = useState([]);
  const [lotId, setLotId] = useState("");
  const [spaces, setSpaces] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [viewMode, setViewMode] = useState("floor");
  const [wheelFilter, setWheelFilter] = useState(() => {
    const w = searchParams.get("wheels");
    return ["2", "3", "4"].includes(w) ? w : "ALL";
  });
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState(null);
  const [rotaryCategory, setRotaryCategory] = useState(() => {
    const w = Number(searchParams.get("wheels"));
    return [2, 3, 4].includes(w) ? w : 4;
  });

  // Inspector inline forms
  const [allocPlate, setAllocPlate] = useState("");
  const [reserveNote, setReserveNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const reqLot = searchParams.get("lotId");
    Promise.all([parkingApi.getParkingLots(), parkingApi.getVehicles()])
      .then(([lotData, vehicleData]) => {
        if (!active) return;
        setLots(lotData);
        setVehicles(vehicleData);
        setLotId(prev => {
          if (reqLot && lotData.some(l => l.id === reqLot)) return reqLot;
          if (prev && lotData.some(l => l.id === prev)) return prev;
          return lotData[0]?.id || "";
        });
        if (!lotData.length) setLoading(false);
      })
      .catch(e => {
        if (active) {
          setLoading(false);
          onToast?.({ type: "error", message: e.message });
        }
      });
    return () => { active = false; };
  }, [refreshKey, searchParams]);

  async function loadSpaces(id = lotId) {
    if (!id) {
      setSpaces([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [spaceData, vehicleData] = await Promise.all([
        parkingApi.getLotSpaces(id),
        parkingApi.getVehicles()
      ]);
      setSpaces(spaceData);
      setVehicles(vehicleData);
    } catch (e) {
      onToast?.({ type: "error", message: e.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSpaces(lotId);
  }, [lotId, refreshKey]);

  const selectedSpace = useMemo(
    () => spaces.find(s => s.id === selectedId) || null,
    [spaces, selectedId]
  );

  const zoneStats = useMemo(() => {
    const out = {};
    [2, 3, 4].forEach(w => {
      const group = spaces.filter(s => Number(s.wheelCategory) === w);
      const occupied = group.filter(s => getSlotStatus(s) === "occupied").length;
      const reserved = group.filter(s => getSlotStatus(s) === "reserved").length;
      out[w] = { total: group.length, occupied, reserved, available: group.length - occupied - reserved };
    });
    return out;
  }, [spaces]);

  const filteredSpaces = useMemo(
    () =>
      spaces.filter(s => {
        if (wheelFilter !== "ALL" && Number(s.wheelCategory) !== Number(wheelFilter)) return false;
        if (statusFilter !== "ALL" && getSlotStatus(s) !== statusFilter) return false;
        return true;
      }),
    [spaces, wheelFilter, statusFilter]
  );

  const groupedCategories = [...new Set(filteredSpaces.map(s => Number(s.wheelCategory)))].sort((a, b) => a - b);

  function selectLot(id) {
    setLotId(id);
    setSelectedId(null);
    if (id) setSearchParams({ lotId: id });
  }

  async function allocateToSlot(e) {
    e.preventDefault();
    if (!selectedSpace) return;
    const plate = allocPlate.trim().toUpperCase();
    if (!plate) return onToast({ type: "error", message: "Enter a license plate to allocate this slot." });
    setBusy(true);
    try {
      const res = await parkingApi.parkVehicle({
        licensePlate: plate,
        wheelCount: selectedSpace.wheelCategory,
        parkingLotId: selectedSpace.parkingLotId || lotId,
        preferredSpaceId: selectedSpace.id
      });
      onToast({ type: "success", message: `${res.licensePlate} parked in slot ${res.slotNumber}.` });
      setAllocPlate("");
      onChanged?.();
      await loadSpaces(lotId);
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function releaseSlot() {
    if (!selectedSpace?.occupiedByVehicleLicensePlate) return;
    setBusy(true);
    try {
      await parkingApi.unparkVehicle({ licensePlate: selectedSpace.occupiedByVehicleLicensePlate });
      onToast({
        type: "success",
        message: `${selectedSpace.occupiedByVehicleLicensePlate} released from ${selectedSpace.slotNumber}.`
      });
      onChanged?.();
      await loadSpaces(lotId);
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function toggleReservation(reserve) {
    if (!selectedSpace) return;
    setBusy(true);
    try {
      await parkingApi.updateSlotReservation(selectedSpace.id, {
        reserved: reserve,
        reservedFor: reserve ? reserveNote.trim() || "Reserved" : null
      });
      onToast({
        type: "success",
        message: reserve
          ? `Slot ${selectedSpace.slotNumber} marked as reserved.`
          : `Reservation cleared for ${selectedSpace.slotNumber}.`
      });
      setReserveNote("");
      onChanged?.();
      await loadSpaces(lotId);
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  const eligibleVehicles = selectedSpace
    ? vehicles.filter(v => !v.parkedInSpaceId && Number(v.wheelCount) === Number(selectedSpace.wheelCategory))
    : [];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-header-kicker">Interactive Deck Schematic</div>
          <h2>Parking Layout</h2>
          <p>Select any bay to inspect vehicle details, allocate, release, or manage reservations.</p>
        </div>

        <div className="seg-tabs" role="tablist" aria-label="Layout view mode">
          <button
            className={`seg-tab ${viewMode === "floor" ? "active" : ""}`}
            onClick={() => setViewMode("floor")}
          >
            <Grid2x2 size={14} /> Floor Schematic
          </button>
          <button
            className={`seg-tab ${viewMode === "wheel" ? "active" : ""}`}
            onClick={() => setViewMode("wheel")}
          >
            <Disc size={14} /> Rotary Mechanism
          </button>
        </div>
      </div>

      <div className="filter-strip">
        <div className="filter-group">
          {lots.map(lot => (
            <button
              key={lot.id}
              className={`tag-btn ${lotId === lot.id ? "active" : ""}`}
              onClick={() => selectLot(lot.id)}
            >
              {lot.name}{!lot.active ? " (Inactive)" : ""}
              <span className="tag-count">{lot.availableSpaces}/{lot.totalSpaces}</span>
            </button>
          ))}
        </div>

        <div className="bay-legend">
          <span><i className="legend-swatch available" /> Available</span>
          <span><i className="legend-swatch occupied" /> Occupied</span>
          <span><i className="legend-swatch reserved" /> Reserved</span>
        </div>
      </div>

      <div className="filter-strip">
        <div className="filter-group">
          {["ALL", "2", "3", "4"].map(val => (
            <button
              key={val}
              className={`tag-btn ${wheelFilter === val ? "active" : ""}`}
              onClick={() => setWheelFilter(val)}
            >
              {val === "ALL" ? "All Categories" : `${val}-Wheel`}
            </button>
          ))}
        </div>
        <div className="filter-group">
          {["ALL", "available", "occupied", "reserved"].map(st => (
            <button
              key={st}
              className={`tag-btn ${statusFilter === st ? "active" : ""}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === "ALL" ? "All States" : st.charAt(0).toUpperCase() + st.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="layout-workspace">
        <section className="panel">
          {viewMode === "wheel" && (
            <div style={{ padding: "20px 20px 10px", borderBottom: "1px solid var(--border)" }}>
              <div className="wheel-panel-body" style={{ padding: 0 }}>
                <WheelMechanismSvg
                  activeCategory={rotaryCategory}
                  zoneStats={zoneStats}
                  onSelectCategory={w => {
                    setRotaryCategory(w);
                    setWheelFilter(String(w));
                  }}
                />
                <div className="wheel-zones">
                  {[2, 3, 4].map(w => {
                    const meta = getWheelMeta(w);
                    const st = zoneStats[w] || { total: 0, available: 0, occupied: 0, reserved: 0 };
                    return (
                      <button
                        key={w}
                        type="button"
                        className={`zone-row ${rotaryCategory === w ? "active" : ""}`}
                        onClick={() => {
                          setRotaryCategory(w);
                          setWheelFilter(String(w));
                        }}
                      >
                        <div className="zone-row-top">
                          <div className="zone-row-title">
                            <span className="zone-code">{meta.prefix}</span>
                            <span>{meta.label}</span>
                          </div>
                          <div className="zone-counts"><strong>{st.available}</strong> open / {st.total}</div>
                        </div>
                        <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>
                          OCC {st.occupied} · RES {st.reserved} · INDEX {Math.abs(meta.angle)}°
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="empty-state">Loading deck layout…</div>
          ) : groupedCategories.length ? (
            <div className="floor-deck">
              {groupedCategories.map(cat => {
                const meta = getWheelMeta(cat);
                const group = filteredSpaces.filter(s => Number(s.wheelCategory) === cat);
                const st = zoneStats[cat] || { available: 0, occupied: 0, reserved: 0 };
                return (
                  <div key={cat}>
                    <div className="zone-section-head">
                      <div className="zone-section-title">
                        <span className="zone-code">{meta.zone}</span>
                        <WheelIcon wheels={cat} size={17} />
                        <h4>{meta.label} Bays</h4>
                      </div>
                      <div className="zone-section-meta">
                        <span style={{ color: "var(--open)" }}>OPEN {st.available}</span>
                        <span>OCC {st.occupied}</span>
                        <span style={{ color: "var(--orange-dark)" }}>RES {st.reserved}</span>
                      </div>
                    </div>

                    <div className="bay-grid">
                      {group.map(space => {
                        const status = getSlotStatus(space);
                        const isSelected = selectedId === space.id;
                        return (
                          <button
                            key={space.id}
                            type="button"
                            className={`bay-tile ${status} ${isSelected ? "selected" : ""}`}
                            onClick={() => {
                              setSelectedId(space.id);
                              setAllocPlate("");
                              setReserveNote("");
                            }}
                          >
                            <div className="bay-tile-top">
                              <span className="bay-code">{space.slotNumber}</span>
                              <span className="bay-cat">{meta.code}</span>
                            </div>

                            <div className="bay-mid">
                              {status === "occupied" ? (
                                <WheelIcon wheels={cat} size={24} />
                              ) : status === "reserved" ? (
                                <Lock size={19} style={{ color: "var(--orange-dark)" }} />
                              ) : (
                                <span className="bay-empty-mark">OPEN</span>
                              )}
                            </div>

                            <div className="bay-foot">
                              {status === "occupied"
                                ? space.occupiedByVehicleLicensePlate || "OCCUPIED"
                                : status === "reserved"
                                  ? space.reservedFor || "RESERVED"
                                  : "AVAILABLE"}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <strong>No slots match the current filters</strong>
              <span>Adjust wheel or status filters, or ask an administrator to configure capacity.</span>
            </div>
          )}
        </section>

        {/* Contextual Right-Hand Bay Inspector */}
        <aside className="panel inspector">
          <div className="panel-head">
            <div>
              <h3>Slot Inspector</h3>
              <p>{selectedSpace ? "Contextual bay telemetry & actions." : "Select a slot from the deck."}</p>
            </div>
            {selectedSpace && (
              <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setSelectedId(null)} aria-label="Clear selection">
                <X size={14} />
              </button>
            )}
          </div>

          {selectedSpace ? (() => {
            const status = getSlotStatus(selectedSpace);
            const meta = getWheelMeta(selectedSpace.wheelCategory);
            return (
              <div className="inspector-body">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)" }}>
                      {meta.zone}
                    </div>
                    <div className="inspector-slot-title">{selectedSpace.slotNumber}</div>
                  </div>
                  <span className={`status-badge ${status}`}>
                    <i className="status-dot" />
                    {status}
                  </span>
                </div>

                {status === "occupied" && (
                  <div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 9.5, color: "var(--text-muted)", marginBottom: 6 }}>
                      PARKED VEHICLE
                    </div>
                    <span className="plate-tag lg">{selectedSpace.occupiedByVehicleLicensePlate}</span>
                  </div>
                )}

                <div className="inspector-kv">
                  <div>
                    <small>Category</small>
                    <strong>{meta.label}</strong>
                  </div>
                  <div>
                    <small>Facility</small>
                    <strong>{selectedSpace.parkingLotName || "—"}</strong>
                  </div>
                  {status === "occupied" && (
                    <>
                      <div>
                        <small>Entry Time</small>
                        <strong className="mono">{formatDateTime(selectedSpace.entryTime)}</strong>
                      </div>
                      <div>
                        <small>Elapsed</small>
                        <strong className="mono">{formatDuration(selectedSpace.entryTime, null)}</strong>
                      </div>
                    </>
                  )}
                  {status === "reserved" && (
                    <div style={{ gridColumn: "1 / -1" }}>
                      <small>Reserved For</small>
                      <strong>{selectedSpace.reservedFor || "Administration Hold"}</strong>
                    </div>
                  )}
                </div>

                <div className="inspector-divider" />

                {status === "occupied" && (
                  <button className="btn btn-primary btn-lg" disabled={busy} onClick={releaseSlot}>
                    <ArrowLeftRight size={15} />
                    {busy ? "Releasing…" : "Release Vehicle"}
                  </button>
                )}

                {(status === "available" || (status === "reserved" && isAdmin)) && (
                  <form onSubmit={allocateToSlot} style={{ display: "grid", gap: 10 }}>
                    <div className="field">
                      <label htmlFor="insp-plate">Allocate {meta.code} Vehicle</label>
                      <input
                        id="insp-plate"
                        className="input input-mono"
                        placeholder="MH12AB1234"
                        maxLength={20}
                        value={allocPlate}
                        onChange={e => setAllocPlate(e.target.value.toUpperCase())}
                      />
                    </div>
                    {eligibleVehicles.length > 0 && (
                      <div className="filter-group">
                        {eligibleVehicles.slice(0, 4).map(v => (
                          <button
                            key={v.licensePlate}
                            type="button"
                            className="tag-btn"
                            onClick={() => setAllocPlate(v.licensePlate)}
                          >
                            {v.licensePlate}
                          </button>
                        ))}
                      </div>
                    )}
                    <button className="btn btn-primary btn-lg" disabled={busy}>
                      {busy ? "Allocating…" : `Park in ${selectedSpace.slotNumber}`}
                    </button>
                  </form>
                )}

                {isAdmin && status === "available" && (
                  <>
                    <div className="inspector-divider" />
                    <div style={{ display: "grid", gap: 8 }}>
                      <div className="field">
                        <label htmlFor="insp-reserve">Reserve Slot (Admin)</label>
                        <input
                          id="insp-reserve"
                          className="input"
                          placeholder="e.g. Maintenance / VIP / Fleet"
                          value={reserveNote}
                          onChange={e => setReserveNote(e.target.value)}
                        />
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={busy}
                        onClick={() => toggleReservation(true)}
                      >
                        <Lock size={13} /> Hold Reservation
                      </button>
                    </div>
                  </>
                )}

                {isAdmin && status === "reserved" && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={busy}
                    onClick={() => toggleReservation(false)}
                  >
                    <Unlock size={13} /> Clear Reservation
                  </button>
                )}

                {!isAdmin && status === "reserved" && (
                  <div className="alert alert-warn">
                    This slot is held by facility administration and cannot be allocated.
                  </div>
                )}
              </div>
            );
          })() : (
            <div className="empty-state">
              <Grid2x2 size={24} style={{ color: "var(--border-strong)" }} />
              <strong>No bay selected</strong>
              <span>Click any slot on the deck to view telemetry and perform actions.</span>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
