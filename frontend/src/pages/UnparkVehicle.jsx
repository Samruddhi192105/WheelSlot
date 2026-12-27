import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeftRight, CheckCircle2, Search, Truck } from "lucide-react";
import LicensePlate from "../components/LicensePlate";
import { WheelCategoryIcon } from "../components/VehicleIcons";
import { getWheelMeta } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

export default function UnparkVehicle({ onToast, onChanged, refreshKey }) {
  const [searchParams] = useSearchParams();
  const [plate, setPlate] = useState(() => (searchParams.get("plate") || "").toUpperCase());
  const [filter, setFilter] = useState("");
  const [parked, setParked] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [busy, setBusy] = useState(false);
  const [released, setReleased] = useState(null);

  useEffect(() => {
    const incoming = searchParams.get("plate");
    if (incoming) setPlate(incoming.toUpperCase());
  }, [searchParams]);

  async function loadParked() {
    setLoadingList(true);
    try {
      const [vehicles, spaces] = await Promise.all([
        parkingApi.getVehicles(),
        parkingApi.getSpaces()
      ]);
      const spaceMap = new Map(spaces.map(s => [s.id, s]));
      setParked(
        vehicles
          .filter(v => v.parkedInSpaceId)
          .map(v => ({
            ...v,
            space: spaceMap.get(v.parkedInSpaceId) || null
          }))
      );
    } catch {
      setParked([]);
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    loadParked();
  }, [refreshKey]);

  const filteredParked = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return parked;
    return parked.filter(
      v =>
        v.licensePlate.toLowerCase().includes(q) ||
        v.space?.slotNumber?.toLowerCase().includes(q) ||
        v.space?.parkingLotName?.toLowerCase().includes(q)
    );
  }, [parked, filter]);

  async function releasePlate(rawPlate, spaceInfo = null) {
    const cleaned = (rawPlate || "").trim().toUpperCase();
    if (!cleaned) return onToast({ type: "error", message: "Enter the vehicle registration number." });
    setBusy(true);
    try {
      const result = await parkingApi.unparkVehicle({ licensePlate: cleaned });
      onToast({
        type: "success",
        message: typeof result === "string" ? result : `${cleaned} released successfully.`
      });
      setReleased({
        licensePlate: cleaned,
        slotNumber: spaceInfo?.slotNumber || parked.find(p => p.licensePlate === cleaned)?.space?.slotNumber || "—",
        parkingLotName: spaceInfo?.parkingLotName || parked.find(p => p.licensePlate === cleaned)?.space?.parkingLotName || "Facility",
        time: new Date()
      });
      if (cleaned === plate.trim().toUpperCase()) setPlate("");
      onChanged();
      await loadParked();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    releasePlate(plate);
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> VEHICLE EXIT</div>
          <h2>Release a vehicle</h2>
          <p>Enter a registration number or pick a parked vehicle below to free its bay immediately.</p>
        </div>
      </section>

      <div className="form-layout">
        <div style={{ display: "grid", gap: 16 }}>
          <section className="panel form-panel">
            <div className="form-title-icon amber">
              <ArrowLeftRight size={22} />
            </div>
            <div className="form-heading">
              <h3>Quick exit terminal</h3>
              <p>The bay becomes immediately available for the next matching vehicle.</p>
            </div>

            <form onSubmit={submit} className="form-fields">
              <label>
                Vehicle registration number
                <input
                  value={plate}
                  onChange={e => setPlate(e.target.value.toUpperCase())}
                  placeholder="e.g. MH12AB1234"
                  maxLength={20}
                  autoComplete="off"
                  style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.08em", fontSize: 14 }}
                />
              </label>

              <div className="plate-preview-box">
                <span>EXIT PLATE</span>
                <LicensePlate plate={plate} size="lg" />
              </div>

              <button className="button button-primary button-wide" disabled={busy}>
                {busy ? "Releasing bay…" : <><Truck size={17} /> Confirm vehicle exit</>}
              </button>
            </form>
          </section>

          {released && (
            <div className="ticket-card exit">
              <div className="ticket-header">
                <CheckCircle2 size={20} style={{ color: "var(--cyan)" }} />
                <strong>Exit completed</strong>
              </div>
              <LicensePlate plate={released.licensePlate} size="md" />
              <div className="ticket-divider" />
              <div className="ticket-meta-grid">
                <div>
                  <small>FREED BAY</small>
                  <strong style={{ fontFamily: "var(--font-mono)" }}>{released.slotNumber}</strong>
                </div>
                <div>
                  <small>FACILITY</small>
                  <strong>{released.parkingLotName}</strong>
                </div>
                <div>
                  <small>CHECK-OUT</small>
                  <strong>{released.time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</strong>
                </div>
                <div>
                  <small>BAY STATUS</small>
                  <strong style={{ color: "var(--lime)" }}>AVAILABLE</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className="panel">
          <div className="panel-heading" style={{ marginBottom: 12 }}>
            <div>
              <div className="eyebrow">ACTIVE ON DECK</div>
              <h3>Currently parked ({parked.length})</h3>
            </div>
          </div>

          <div className="search-box" style={{ width: "100%", marginBottom: 12 }}>
            <Search size={15} />
            <input
              value={filter}
              onChange={e => setFilter(e.target.value)}
              placeholder="Filter plate, bay, or facility…"
            />
          </div>

          {loadingList ? (
            <div className="loading-line">Loading parked vehicles…</div>
          ) : filteredParked.length ? (
            <div className="quick-release-list">
              {filteredParked.map(v => (
                <div className="quick-release-item" key={v.licensePlate}>
                  <div className="quick-release-info">
                    <LicensePlate plate={v.licensePlate} size="sm" />
                    <small style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <WheelCategoryIcon wheels={v.wheelCount} size={13} />
                      {getWheelMeta(v.wheelCount).shortLabel} ·{" "}
                      <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                        {v.space?.slotNumber || "—"}
                      </span>
                      {v.space?.parkingLotName ? ` · ${v.space.parkingLotName}` : ""}
                    </small>
                  </div>
                  <button
                    className="button button-amber button-small"
                    disabled={busy}
                    onClick={() => releasePlate(v.licensePlate, v.space)}
                  >
                    Release
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact-empty" style={{ flexDirection: "column" }}>
              <Truck size={24} />
              <strong>{parked.length ? "No matching parked vehicles" : "All bays are clear"}</strong>
              <span>Parked vehicles will appear here for one-click exit.</span>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
