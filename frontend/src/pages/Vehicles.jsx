import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Plus, Search, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { WheelIcon } from "../components/VehicleIcons";
import { getWheelMeta } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

export default function Vehicles({ onToast, onChanged, refreshKey }) {
  const { isAdmin } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [plate, setPlate] = useState("");
  const [wheels, setWheels] = useState("4");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setVehicles(await parkingApi.getVehicles());
    } catch (err) {
      onToast?.({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [refreshKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles.filter(v => {
      const parked = Boolean(v.parkedInSpaceId);
      if (statusFilter === "PARKED" && !parked) return false;
      if (statusFilter === "IDLE" && parked) return false;
      if (q) {
        return (
          v.licensePlate.toLowerCase().includes(q) ||
          v.slotNumber?.toLowerCase().includes(q) ||
          v.parkingLotName?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [vehicles, query, statusFilter]);

  async function handleRegister(e) {
    e.preventDefault();
    const cleaned = plate.trim().toUpperCase();
    if (!cleaned) return onToast({ type: "error", message: "Enter a vehicle registration number." });
    setBusy(true);
    try {
      await parkingApi.registerVehicle({ licensePlate: cleaned, wheelCount: Number(wheels) });
      onToast({ type: "success", message: `Vehicle ${cleaned} registered.` });
      setPlate("");
      onChanged?.();
      await load();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleRelease(licensePlate) {
    setBusy(true);
    try {
      await parkingApi.unparkVehicle({ licensePlate });
      onToast({ type: "success", message: `${licensePlate} released.` });
      onChanged?.();
      await load();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(licensePlate) {
    setBusy(true);
    try {
      await parkingApi.deleteVehicle(licensePlate);
      onToast({ type: "success", message: `${licensePlate} removed.` });
      onChanged?.();
      await load();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-header-kicker">Fleet Registry</div>
          <h2>Vehicle Management</h2>
          <p>
            {isAdmin
              ? "Register and oversee all vehicles across the parking network."
              : "Register your vehicles and monitor their current bay assignments."}
          </p>
        </div>
      </div>

      <div className="split-asymmetric">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Register Vehicle</h3>
              <p>Linked to your WheelSlot account for quick allocation.</p>
            </div>
          </div>
          <form onSubmit={handleRegister} className="panel-pad" style={{ display: "grid", gap: 14 }}>
            <div className="field">
              <label htmlFor="veh-plate">License Plate</label>
              <input
                id="veh-plate"
                className="input input-mono"
                placeholder="MH12AB1234"
                maxLength={20}
                value={plate}
                onChange={e => setPlate(e.target.value.toUpperCase())}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="veh-wheels">Wheel Category</label>
              <select
                id="veh-wheels"
                className="select"
                value={wheels}
                onChange={e => setWheels(e.target.value)}
              >
                <option value="2">2-Wheeler — Motorcycle / Scooter</option>
                <option value="3">3-Wheeler — Auto Rickshaw</option>
                <option value="4">4-Wheeler — Car / SUV</option>
              </select>
            </div>

            <button className="btn btn-primary btn-lg" disabled={busy}>
              <Plus size={16} />
              {busy ? "Saving…" : "Register Vehicle"}
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>{isAdmin ? "All Vehicles" : "My Vehicles"} ({vehicles.length})</h3>
              <p>{vehicles.filter(v => v.parkedInSpaceId).length} currently parked.</p>
            </div>
            <div className="filter-group">
              <div className="seg-tabs">
                {[["ALL", "All"], ["PARKED", "Parked"], ["IDLE", "Not Parked"]].map(([val, lbl]) => (
                  <button
                    key={val}
                    className={`seg-tab ${statusFilter === val ? "active" : ""}`}
                    onClick={() => setStatusFilter(val)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="search-input-wrap" style={{ width: 200 }}>
                <Search size={14} />
                <input
                  className="input"
                  placeholder="Search plate or bay…"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">Loading vehicle records…</div>
          ) : filtered.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Registration</th>
                    <th>Category</th>
                    <th>Bay</th>
                    <th>Facility</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(v => {
                    const meta = getWheelMeta(v.wheelCount);
                    const parked = Boolean(v.parkedInSpaceId);
                    return (
                      <tr key={v.licensePlate}>
                        <td><span className="plate-tag">{v.licensePlate}</span></td>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <WheelIcon wheels={v.wheelCount} size={14} />
                            {meta.code}
                          </span>
                        </td>
                        <td className="mono">{v.slotNumber || "—"}</td>
                        <td>{v.parkingLotName || "—"}</td>
                        <td>
                          <span className={`status-badge ${parked ? "occupied" : "available"}`}>
                            <i className="status-dot" />
                            {parked ? "Parked" : "Not Parked"}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          {parked ? (
                            <button
                              className="btn btn-outline btn-sm"
                              disabled={busy}
                              onClick={() => handleRelease(v.licensePlate)}
                            >
                              <ArrowLeftRight size={13} /> Release
                            </button>
                          ) : (
                            <button
                              className="btn btn-danger btn-sm"
                              disabled={busy}
                              onClick={() => handleDelete(v.licensePlate)}
                              title="Remove vehicle record"
                            >
                              <Trash2 size={13} /> Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <strong>No matching vehicles</strong>
              <span>Register a vehicle on the left or change your filter.</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
