import { useEffect, useMemo, useState } from "react";
import { CircleParking, RefreshCw, Search } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ParkingGrid from "../components/ParkingGrid";
import SlotModal from "../components/SlotModal";
import { isSpaceOccupied, pct } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

export default function ParkingSpaces({ refreshKey, onToast, onChanged }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedId = searchParams.get("lotId");
  const [lots, setLots] = useState([]);
  const [lotId, setLotId] = useState("");
  const [spaces, setSpaces] = useState([]);
  const [wheelFilter, setWheelFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [selectedSpace, setSelectedSpace] = useState(null);
  const [releasing, setReleasing] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    parkingApi
      .getParkingLots()
      .then(data => {
        if (!active) return;
        setLots(data);
        setLotId(prev => {
          if (requestedId && data.some(lot => lot.id === requestedId)) return requestedId;
          if (prev && data.some(lot => lot.id === prev)) return prev;
          return data[0]?.id || "";
        });
        if (!data.length) {
          setSpaces([]);
          setLoading(false);
        }
      })
      .catch(e => {
        if (active) {
          setLoading(false);
          onToast({ type: "error", message: e.message });
        }
      });
    return () => { active = false; };
  }, [refreshKey, requestedId]);

  async function load(id = lotId) {
    if (!id) {
      setLoading(false);
      setSpaces([]);
      return;
    }
    setLoading(true);
    try {
      setSpaces(await parkingApi.getLotSpaces(id));
    } catch (e) {
      onToast({ type: "error", message: e.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(lotId);
  }, [lotId, refreshKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return spaces.filter(s => {
      if (wheelFilter !== "ALL" && Number(s.wheelCategory) !== Number(wheelFilter)) return false;
      const occ = isSpaceOccupied(s);
      if (statusFilter === "OPEN" && occ) return false;
      if (statusFilter === "OCCUPIED" && !occ) return false;
      if (q) {
        const hitSlot = s.slotNumber?.toLowerCase().includes(q);
        const hitPlate = s.occupiedByVehicleLicensePlate?.toLowerCase().includes(q);
        if (!hitSlot && !hitPlate) return false;
      }
      return true;
    });
  }, [spaces, wheelFilter, statusFilter, query]);

  const occupiedCount = spaces.filter(isSpaceOccupied).length;
  const openCount = spaces.length - occupiedCount;

  function selectLot(id) {
    setLotId(id);
    if (id) setSearchParams({ lotId: id });
  }

  async function handleRelease(plate) {
    if (!plate) return;
    setReleasing(true);
    try {
      await parkingApi.unparkVehicle({ licensePlate: plate });
      onToast({ type: "success", message: `${plate} released from bay ${selectedSpace?.slotNumber || ""}.` });
      setSelectedSpace(null);
      onChanged?.();
      await load(lotId);
    } catch (e) {
      onToast({ type: "error", message: e.message });
    } finally {
      setReleasing(false);
    }
  }

  function handleParkHere(space) {
    setSelectedSpace(null);
    navigate(`/park?lotId=${encodeURIComponent(space.parkingLotId || lotId)}&wheels=${space.wheelCategory}`);
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> INTERACTIVE DECK</div>
          <h2>Parking deck</h2>
          <p>Click any bay to inspect details, park a matching vehicle, or release it on exit.</p>
        </div>
        <button className="button button-secondary" onClick={() => load()} disabled={loading}>
          <RefreshCw size={15} className={loading ? "spin" : ""} /> Refresh deck
        </button>
      </section>

      {lots.length > 0 && (
        <div className="filter-pills">
          {lots.map(lot => (
            <button
              key={lot.id}
              className={`filter-pill ${lotId === lot.id ? "active" : ""}`}
              onClick={() => selectLot(lot.id)}
            >
              {lot.name}{!lot.active ? " (inactive)" : ""}
              <span className="pill-count">{lot.availableSpaces}/{lot.totalSpaces}</span>
            </button>
          ))}
        </div>
      )}

      <div className="summary-strip">
        <div className="summary-mini">
          <div><small>TOTAL BAYS</small><strong>{spaces.length}</strong></div>
          <span className="subtle-chip cyan">DECK</span>
        </div>
        <div className="summary-mini">
          <div><small>OPEN NOW</small><strong style={{ color: "var(--lime)" }}>{openCount}</strong></div>
          <span className="subtle-chip">READY</span>
        </div>
        <div className="summary-mini">
          <div><small>OCCUPIED</small><strong style={{ color: "var(--amber)" }}>{occupiedCount}</strong></div>
          <span className="subtle-chip amber">PARKED</span>
        </div>
        <div className="summary-mini">
          <div><small>UTILIZATION</small><strong>{pct(occupiedCount, spaces.length)}%</strong></div>
          <span className="subtle-chip">{filtered.length} SHOWN</span>
        </div>
      </div>

      <section className="panel">
        <div className="table-toolbar">
          <div className="filter-pills">
            {["ALL", "2", "3", "4"].map(val => (
              <button
                key={val}
                className={`filter-pill ${wheelFilter === val ? "active" : ""}`}
                onClick={() => setWheelFilter(val)}
              >
                {val === "ALL" ? "All wheels" : `${val}W`}
              </button>
            ))}
            {["ALL", "OPEN", "OCCUPIED"].map(st => (
              <button
                key={st}
                className={`filter-pill ${statusFilter === st ? "active" : ""}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === "ALL" ? "All status" : st === "OPEN" ? "Open" : "Occupied"}
              </button>
            ))}
          </div>

          <div className="search-box">
            <Search size={15} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search slot or plate…"
            />
          </div>
        </div>

        <div className="panel-heading" style={{ marginBottom: 14 }}>
          <div>
            <h3>
              <CircleParking size={18} /> {lots.find(l => l.id === lotId)?.name || "Select a facility"}
            </h3>
            <p className="panel-description">Lime LED = available · Amber LED = occupied</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-line">Loading bays…</div>
        ) : (
          <ParkingGrid spaces={filtered} onSelectSpace={setSelectedSpace} />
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
