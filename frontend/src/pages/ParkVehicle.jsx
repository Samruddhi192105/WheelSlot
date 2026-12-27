import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CarFront, CheckCircle2, Info, Ticket } from "lucide-react";
import LicensePlate from "../components/LicensePlate";
import { WheelCategoryIcon } from "../components/VehicleIcons";
import { getWheelMeta } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

export default function ParkVehicle({ onToast, onChanged, refreshKey }) {
  const [searchParams] = useSearchParams();
  const [plate, setPlate] = useState("");
  const [wheels, setWheels] = useState(() => {
    const w = searchParams.get("wheels");
    return ["2", "3", "4"].includes(w) ? w : "4";
  });
  const [lots, setLots] = useState([]);
  const [lotId, setLotId] = useState("");
  const [vacancy, setVacancy] = useState({});
  const [loadingLots, setLoadingLots] = useState(true);
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState(null);

  useEffect(() => {
    const w = searchParams.get("wheels");
    if (["2", "3", "4"].includes(w)) setWheels(w);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoadingLots(true);
    const requestedLot = searchParams.get("lotId");
    parkingApi
      .getParkingLots()
      .then(data => {
        if (!active) return;
        const activeLots = data.filter(l => l.active);
        setLots(activeLots);
        setLotId(prev => {
          if (requestedLot && activeLots.some(l => l.id === requestedLot)) return requestedLot;
          if (prev && activeLots.some(l => l.id === prev)) return prev;
          return activeLots[0]?.id || "";
        });
      })
      .catch(e => {
        if (active) onToast({ type: "error", message: e.message });
      })
      .finally(() => {
        if (active) setLoadingLots(false);
      });
    return () => { active = false; };
  }, [refreshKey, searchParams]);

  useEffect(() => {
    if (!lotId) {
      setVacancy({});
      return;
    }
    let active = true;
    parkingApi
      .getLotVacancy(lotId)
      .then(data => { if (active) setVacancy(data || {}); })
      .catch(() => { if (active) setVacancy({}); });
    return () => { active = false; };
  }, [lotId, refreshKey]);

  async function submit(e) {
    e.preventDefault();
    const cleaned = plate.trim().toUpperCase();
    if (!cleaned) return onToast({ type: "error", message: "Enter a vehicle registration number." });
    if (!lotId) return onToast({ type: "error", message: "Select a parking facility." });
    setBusy(true);
    try {
      const result = await parkingApi.parkVehicle({
        licensePlate: cleaned,
        wheelCount: Number(wheels),
        parkingLotId: lotId
      });
      setTicket({
        licensePlate: result.licensePlate || cleaned,
        wheelCount: result.wheelCount || Number(wheels),
        slotNumber: result.slotNumber || "ASSIGNED",
        parkingLotId: result.parkingLotId || lotId,
        parkingLotName: result.parkingLotName || lots.find(l => l.id === lotId)?.name || "Facility",
        time: new Date()
      });
      onToast({
        type: "success",
        message: result.slotNumber
          ? `Parked at ${result.slotNumber} (${result.parkingLotName}).`
          : "Vehicle parked successfully."
      });
      setPlate("");
      onChanged();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> VEHICLE INTAKE</div>
          <h2>Park a vehicle</h2>
          <p>Choose a facility, pick the wheel class, and generate an instant bay ticket.</p>
        </div>
      </section>

      <div className="form-layout">
        <section className="panel form-panel">
          <div className="form-title-icon">
            <CarFront size={22} />
          </div>
          <div className="form-heading">
            <h3>New parking entry</h3>
            <p>WheelSlot assigns the lowest open bay matching your wheel category.</p>
          </div>

          {!loadingLots && !lots.length && (
            <div className="inline-alert" style={{ marginTop: 16 }}>
              No active facilities are available. Activate or create one in{" "}
              <Link to="/lots" className="text-link">Facilities</Link> first.
            </div>
          )}

          <form onSubmit={submit} className="form-fields">
            <label>
              Parking facility
              <select value={lotId} onChange={e => setLotId(e.target.value)}>
                <option value="">Select an active facility</option>
                {lots.map(lot => (
                  <option value={lot.id} key={lot.id}>
                    {lot.name} — {lot.availableSpaces} open / {lot.totalSpaces} total
                  </option>
                ))}
              </select>
            </label>

            <div>
              <div style={{ fontSize: 11.5, color: "var(--text-secondary)", fontWeight: 600, marginBottom: 8 }}>
                Vehicle wheel category
              </div>
              <div className="wheel-picker">
                {[2, 3, 4].map(w => {
                  const meta = getWheelMeta(w);
                  const open = Number(vacancy[w] ?? 0);
                  const active = Number(wheels) === w;
                  return (
                    <button
                      type="button"
                      key={w}
                      className={`wheel-option ${active ? "selected" : ""}`}
                      onClick={() => setWheels(String(w))}
                    >
                      <div className="wheel-option-icon">
                        <WheelCategoryIcon wheels={w} size={19} />
                      </div>
                      <div>
                        <strong>{meta.shortLabel}</strong>
                        <small style={{ display: "block" }}>{meta.desc}</small>
                      </div>
                      <span className={`wheel-avail ${open === 0 ? "full" : ""}`}>
                        {lotId ? (open === 0 ? "0 open" : `${open} open`) : "—"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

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
              <span>LIVE PLATE PREVIEW</span>
              <LicensePlate plate={plate} size="lg" />
            </div>

            <button
              className="button button-primary button-wide"
              disabled={busy || loadingLots || !lots.length}
            >
              {busy ? "Allocating bay…" : <><Ticket size={17} /> Assign bay & generate ticket</>}
            </button>
          </form>
        </section>

        <div style={{ display: "grid", gap: 16 }}>
          {ticket && (
            <div className="ticket-card">
              <div className="ticket-header">
                <Ticket size={20} style={{ color: "var(--lime)" }} />
                <strong>Entry ticket issued</strong>
              </div>
              <div style={{ fontSize: 10, letterSpacing: "0.14em", color: "var(--text-muted)", fontWeight: 700 }}>
                ASSIGNED BAY
              </div>
              <div className="ticket-slot">{ticket.slotNumber}</div>
              <LicensePlate plate={ticket.licensePlate} size="md" />
              <div className="ticket-divider" />
              <div className="ticket-meta-grid">
                <div>
                  <small>FACILITY</small>
                  <strong>{ticket.parkingLotName}</strong>
                </div>
                <div>
                  <small>CATEGORY</small>
                  <strong>{getWheelMeta(ticket.wheelCount).shortLabel}</strong>
                </div>
                <div>
                  <small>CHECK-IN</small>
                  <strong>{ticket.time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</strong>
                </div>
                <div>
                  <small>STATUS</small>
                  <strong style={{ color: "var(--lime)" }}>CONFIRMED</strong>
                </div>
              </div>
              <div className="ticket-actions">
                <Link
                  to={`/spaces?lotId=${encodeURIComponent(ticket.parkingLotId)}`}
                  className="button button-secondary button-small"
                >
                  View on deck <ArrowRight size={13} />
                </Link>
                <button className="button button-primary button-small" onClick={() => setTicket(null)}>
                  Clear ticket
                </button>
              </div>
            </div>
          )}

          <aside className="info-panel">
            <div className="info-icon"><Info size={19} /></div>
            <h3>Smart bay allocation</h3>
            <p>
              WheelSlot atomically locks the lowest vacant slot for the chosen facility and wheel
              category so two vehicles can never receive the same bay.
            </p>
            <div className="info-rule" />
            <div className="info-point">
              <CheckCircle2 size={15} />
              <span>Category availability updates live as you switch facilities.</span>
            </div>
            <div className="info-point">
              <CheckCircle2 size={15} />
              <span>Registration numbers are normalized automatically.</span>
            </div>
            <div className="info-point">
              <CheckCircle2 size={15} />
              <span>All entries persist transactionally to PostgreSQL.</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
