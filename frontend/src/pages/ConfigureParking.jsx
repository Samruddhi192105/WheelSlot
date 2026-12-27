import { useEffect, useState } from "react";
import { AlertTriangle, Minus, Plus, Save, Settings2, ShieldCheck } from "lucide-react";
import { WheelCategoryIcon } from "../components/VehicleIcons";
import { getWheelMeta, isSpaceOccupied } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

const emptyCounts = { 2: "0", 3: "0", 4: "0" };
const emptyNum = { 2: 0, 3: 0, 4: 0 };

export default function ConfigureParking({ onToast, onChanged, refreshKey }) {
  const [lots, setLots] = useState([]);
  const [lotId, setLotId] = useState("");
  const [counts, setCounts] = useState(emptyCounts);
  const [originalCounts, setOriginalCounts] = useState(emptyNum);
  const [occupiedCounts, setOccupiedCounts] = useState(emptyNum);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    parkingApi
      .getParkingLots()
      .then(data => {
        if (!active) return;
        setLots(data);
        setLotId(prev => (data.some(lot => lot.id === prev) ? prev : data[0]?.id || ""));
      })
      .catch(e => {
        if (active) onToast({ type: "error", message: e.message });
      });
    return () => { active = false; };
  }, [refreshKey]);

  useEffect(() => {
    if (!lotId) {
      setCounts(emptyCounts);
      setOriginalCounts(emptyNum);
      setOccupiedCounts(emptyNum);
      return;
    }
    let active = true;
    parkingApi
      .getLotSpaces(lotId)
      .then(spaces => {
        if (!active) return;
        const nextTotal = {};
        const nextOcc = {};
        [2, 3, 4].forEach(w => {
          const group = spaces.filter(s => Number(s.wheelCategory) === w);
          nextTotal[w] = group.length;
          nextOcc[w] = group.filter(isSpaceOccupied).length;
        });
        setOriginalCounts(nextTotal);
        setOccupiedCounts(nextOcc);
        setCounts({
          2: String(nextTotal[2]),
          3: String(nextTotal[3]),
          4: String(nextTotal[4])
        });
      })
      .catch(e => {
        if (active) onToast({ type: "error", message: e.message });
      });
    return () => { active = false; };
  }, [lotId, refreshKey]);

  const selectedLot = lots.find(lot => lot.id === lotId);
  const isInactive = selectedLot && !selectedLot.active;

  function setValue(w, nextVal) {
    const num = Math.max(0, Math.min(5000, Number(nextVal) || 0));
    setCounts(prev => ({ ...prev, [w]: String(num) }));
  }

  function step(w, delta) {
    const current = Number(counts[w]) || 0;
    const floor = occupiedCounts[w] || 0;
    const next = Math.max(floor, Math.min(5000, current + delta));
    setCounts(prev => ({ ...prev, [w]: String(next) }));
  }

  async function submit(e) {
    e.preventDefault();
    if (!lotId) return onToast({ type: "error", message: "Select a parking facility." });
    if (isInactive) return onToast({ type: "error", message: "Activate this facility before configuring spaces." });
    const rawValues = [2, 3, 4].map(wheelCategory => ({
      wheelCategory,
      raw: String(counts[wheelCategory] ?? "").trim()
    }));
    if (rawValues.some(x => x.raw === "")) {
      return onToast({ type: "error", message: "Enter a space count for every wheel category." });
    }
    const payload = rawValues.map(({ wheelCategory, raw }) => ({ wheelCategory, count: Number(raw) }));
    if (payload.some(x => !Number.isInteger(x.count) || x.count < 0)) {
      return onToast({ type: "error", message: "Enter valid non-negative whole numbers." });
    }
    setBusy(true);
    try {
      const result = await parkingApi.configureLotParking(lotId, payload);
      onToast({
        type: "success",
        message: typeof result === "string" ? result : "Parking spaces configured successfully."
      });
      onChanged();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  const totalProposed = [2, 3, 4].reduce((sum, w) => sum + (Number(counts[w]) || 0), 0);
  const totalOriginal = [2, 3, 4].reduce((sum, w) => sum + (originalCounts[w] || 0), 0);
  const hasChanges = [2, 3, 4].some(w => Number(counts[w]) !== originalCounts[w]);

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> CAPACITY STUDIO</div>
          <h2>Parking configuration</h2>
          <p>Dial in exact bay capacity per wheel category with live occupied-bay safety locks.</p>
        </div>
        <span className="subtle-chip">
          <ShieldCheck size={13} /> BACKEND VALIDATED
        </span>
      </section>

      {lots.length > 0 && (
        <div className="filter-pills">
          {lots.map(lot => (
            <button
              key={lot.id}
              className={`filter-pill ${lotId === lot.id ? "active" : ""}`}
              onClick={() => setLotId(lot.id)}
            >
              {lot.name}{!lot.active ? " (inactive)" : ""}
              <span className="pill-count">{lot.totalSpaces} bays</span>
            </button>
          ))}
        </div>
      )}

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>
              <Settings2 size={18} /> {selectedLot ? selectedLot.name : "Select a facility"}
            </h3>
            <p className="panel-description">
              Total proposed capacity: <strong style={{ color: "var(--lime)", fontFamily: "var(--font-mono)" }}>{totalProposed}</strong> bays
              {totalProposed !== totalOriginal && (
                <span style={{ color: totalProposed > totalOriginal ? "var(--lime)" : "var(--amber)", marginLeft: 8 }}>
                  ({totalProposed > totalOriginal ? "+" : ""}{totalProposed - totalOriginal} net)
                </span>
              )}
            </p>
          </div>
          {hasChanges && (
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() =>
                setCounts({
                  2: String(originalCounts[2]),
                  3: String(originalCounts[3]),
                  4: String(originalCounts[4])
                })
              }
            >
              Reset changes
            </button>
          )}
        </div>

        {isInactive && (
          <div className="inline-alert" style={{ marginBottom: 16 }}>
            <AlertTriangle size={16} />
            This facility is currently inactive. Activate it in Facilities before changing capacity.
          </div>
        )}

        <form onSubmit={submit}>
          <div className="config-grid">
            {[2, 3, 4].map(w => {
              const meta = getWheelMeta(w);
              const val = Number(counts[w]) || 0;
              const orig = originalCounts[w] || 0;
              const occ = occupiedCounts[w] || 0;
              const delta = val - orig;
              const sliderMax = Math.max(50, orig + 25, val + 10);

              return (
                <div className="config-card" key={w}>
                  <div className="config-card-head">
                    <div className={`config-wheel ${meta.accentClass}`}>
                      <WheelCategoryIcon wheels={w} size={22} />
                    </div>
                    <div className="config-item-text">
                      <strong>{meta.label}</strong>
                      <span>
                        {meta.desc} · Slot prefix{" "}
                        <code style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{meta.prefix}-01</code>
                      </span>
                    </div>

                    <span className={`delta-pill ${delta > 0 ? "plus" : delta < 0 ? "minus" : ""}`}>
                      {delta === 0 ? "No change" : delta > 0 ? `+${delta} added` : `${delta} removed`}
                    </span>

                    <div className="stepper-group">
                      <button
                        type="button"
                        className="stepper-btn"
                        disabled={val <= occ}
                        onClick={() => step(w, -1)}
                        aria-label={`Decrease ${meta.label}`}
                      >
                        <Minus size={15} />
                      </button>
                      <div className="number-field">
                        <input
                          type="number"
                          min={0}
                          max={5000}
                          required
                          value={counts[w]}
                          onChange={e => setCounts(c => ({ ...c, [w]: e.target.value }))}
                          aria-label={`${meta.label} capacity`}
                        />
                      </div>
                      <button
                        type="button"
                        className="stepper-btn"
                        onClick={() => step(w, 1)}
                        aria-label={`Increase ${meta.label}`}
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="config-slider-row">
                    <input
                      type="range"
                      className="config-slider"
                      min={occ}
                      max={sliderMax}
                      value={Math.max(occ, Math.min(sliderMax, val))}
                      onChange={e => setValue(w, e.target.value)}
                      disabled={!lotId || isInactive}
                    />
                    <span className="config-slider-meta">
                      Min locked: <strong style={{ color: occ > 0 ? "var(--amber)" : "var(--text-secondary)" }}>{occ}</strong> occupied
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="config-warning">
            <AlertTriangle size={16} />
            <span>Reducing capacity below currently occupied bays is blocked to protect parked vehicles.</span>
          </div>

          <div className="form-actions" style={{ marginTop: 18 }}>
            <span>
              {hasChanges
                ? "Unsaved capacity changes ready to apply."
                : "Capacity matches saved PostgreSQL configuration."}
            </span>
            <button
              className="button button-primary"
              disabled={busy || !lotId || isInactive}
            >
              <Save size={16} />
              {busy ? "Saving…" : "Save configuration"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
