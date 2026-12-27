import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatDateTime, formatDuration, getWheelMeta } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

export default function ParkingHistory({ onToast, refreshKey }) {
  const { isAdmin } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      setSessions(await parkingApi.getSessions());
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
    return sessions.filter(s => {
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (q) {
        return (
          s.licensePlate?.toLowerCase().includes(q) ||
          s.slotNumber?.toLowerCase().includes(q) ||
          s.parkingLotName?.toLowerCase().includes(q) ||
          s.allocatedBy?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sessions, statusFilter, query]);

  const activeCount = sessions.filter(s => s.status === "ACTIVE").length;
  const completedCount = sessions.length - activeCount;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-header-kicker">Session Ledger</div>
          <h2>Parking History</h2>
          <p>
            {isAdmin
              ? "Complete audit log of all parking sessions across facilities."
              : "Parking session records linked to your vehicles."}
          </p>
        </div>
        <button className="btn btn-outline" onClick={load} disabled={loading}>
          <RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh Log
        </button>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div className="seg-tabs">
            {[
              ["ALL", `All (${sessions.length})`],
              ["ACTIVE", `Active (${activeCount})`],
              ["COMPLETED", `Completed (${completedCount})`]
            ].map(([val, lbl]) => (
              <button
                key={val}
                className={`seg-tab ${statusFilter === val ? "active" : ""}`}
                onClick={() => setStatusFilter(val)}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="search-input-wrap">
            <Search size={14} />
            <input
              className="input"
              placeholder="Search plate, bay, facility…"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading session records…</div>
        ) : filtered.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Plate</th>
                  <th>Zone</th>
                  <th>Bay</th>
                  <th>Facility</th>
                  <th>Entry Time</th>
                  <th>Exit Time</th>
                  <th>Duration</th>
                  <th>Operator</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s.id}>
                    <td><span className="plate-tag">{s.licensePlate}</span></td>
                    <td className="mono">{getWheelMeta(s.wheelCount).code}</td>
                    <td className="mono">{s.slotNumber}</td>
                    <td>{s.parkingLotName}</td>
                    <td className="mono" style={{ color: "var(--text-secondary)" }}>{formatDateTime(s.entryTime)}</td>
                    <td className="mono" style={{ color: "var(--text-secondary)" }}>{formatDateTime(s.exitTime)}</td>
                    <td className="mono">{formatDuration(s.entryTime, s.exitTime)}</td>
                    <td>{s.allocatedBy || "System"}</td>
                    <td>
                      <span className={`status-badge ${s.status === "ACTIVE" ? "reserved" : "available"}`}>
                        <i className="status-dot" />
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <strong>No parking sessions recorded</strong>
            <span>Sessions are logged automatically whenever a vehicle is allocated or released.</span>
          </div>
        )}
      </section>
    </div>
  );
}
