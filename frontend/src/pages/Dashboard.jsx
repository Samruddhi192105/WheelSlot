import { useEffect, useState } from "react";
import { Activity, CarFront, CircleParking, Gauge, RefreshCw, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import StatCard from "../components/StatCard";
import ParkingGrid from "../components/ParkingGrid";
import { parkingApi } from "../services/parkingApi";

export default function Dashboard({ onToast, refreshKey }) {
  const [spaces, setSpaces] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [vacancy, setVacancy] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const [spaceData, vehicleData, vacancyData] = await Promise.all([
        parkingApi.getSpaces(), parkingApi.getVehicles(), parkingApi.getVacancy()
      ]);
      setSpaces(spaceData); setVehicles(vehicleData); setVacancy(vacancyData);
    } catch (e) { setError(e.message); onToast?.({type:"error", message:e.message}); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [refreshKey]);

  const occupied = spaces.filter(s => Boolean(s.occupied ?? s.isOccupied)).length;
  const total = spaces.length;
  const available = Math.max(0, total - occupied);
  const rate = total ? Math.round(occupied / total * 100) : 0;
  const categoryRows = [2,3,4].map(w => ({
    wheels:w, total:spaces.filter(s => Number(s.wheelCategory)===w).length,
    available:Number(vacancy[w] ?? 0)
  }));

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div><div className="eyebrow"><span className="eyebrow-line"/> LIVE PARKING OVERVIEW</div><h2>Parking, <em>under control.</em></h2><p>Monitor capacity, manage vehicles and keep every space moving.</p></div>
        <button className="button button-secondary" onClick={load} disabled={loading}><RefreshCw size={16} className={loading?"spin":""}/> Refresh data</button>
      </section>
      {error && <div className="inline-alert"><strong>Could not load live data.</strong> {error} <span>Confirm the backend and database are running.</span></div>}
      <section className="stats-grid">
        <StatCard label="TOTAL CAPACITY" value={loading ? "—" : total} detail="Configured parking spaces" icon={CircleParking} tone="blue"/>
        <StatCard label="AVAILABLE SPACES" value={loading ? "—" : available} detail="Ready for incoming vehicles" icon={CheckCircle2Icon} tone="green"/>
        <StatCard label="OCCUPIED SPACES" value={loading ? "—" : occupied} detail="Currently in use" icon={CarFront} tone="orange"/>
        <StatCard label="OCCUPANCY RATE" value={loading ? "—" : `${rate}%`} detail="Current utilization" icon={Gauge} tone="purple"/>
      </section>
      <section className="dashboard-columns">
        <div className="panel occupancy-panel">
          <div className="panel-heading"><div><div className="eyebrow">CAPACITY ANALYTICS</div><h3>Occupancy overview</h3></div><span className="subtle-chip"><Activity size={13}/> LIVE DATA</span></div>
          <div className="occupancy-main"><div className="occupancy-ring" style={{"--progress":`${rate}%`}}><div><strong>{loading?"—":`${rate}%`}</strong><span>OCCUPIED</span></div></div><div className="occupancy-legend"><div><i className="legend-dot green-dot"/><span>Available</span><b>{loading?"—":available}</b></div><div><i className="legend-dot orange-dot"/><span>Occupied</span><b>{loading?"—":occupied}</b></div><div><i className="legend-dot muted-dot"/><span>Total capacity</span><b>{loading?"—":total}</b></div></div></div>
          <div className="panel-footnote"><TrendingUp size={15}/> Occupancy is calculated from saved parking-space records.</div>
        </div>
        <div className="panel category-panel">
          <div className="panel-heading"><div><div className="eyebrow">SPACE BREAKDOWN</div><h3>By wheel category</h3></div></div>
          <div className="category-list">
            {categoryRows.map(row=><div className="category-row" key={row.wheels}><div className="category-label"><span>{row.wheels}-wheel</span><b>{loading?"—":`${row.available} / ${row.total}`}</b></div><div className="bar-track"><div className="bar-fill" style={{width:`${row.total?row.available/row.total*100:0}%`}}/></div><small>available</small></div>)}
          </div>
          <Link className="text-link" to="/configure">Manage capacity <span>→</span></Link>
        </div>
      </section>
      <section className="panel spaces-preview">
        <div className="panel-heading"><div><div className="eyebrow">PARKING FLOOR</div><h3>Space availability</h3><p className="panel-description">Each tile reflects the latest status returned by your backend.</p></div><Link className="button button-secondary button-small" to="/spaces">View all spaces <span>→</span></Link></div>
        {loading ? <div className="loading-line">Loading parking spaces…</div> : <ParkingGrid spaces={spaces} compact/>}
      </section>
      <section className="panel recent-panel">
        <div className="panel-heading"><div><div className="eyebrow">VEHICLE REGISTER</div><h3>Recently stored vehicles</h3></div><Link className="text-link" to="/vehicles">View all <span>→</span></Link></div>
        {loading ? <div className="loading-line">Loading vehicles…</div> : vehicles.length ? <div className="table-wrap"><table><thead><tr><th>REGISTRATION</th><th>WHEEL TYPE</th><th>PARKING SPACE</th><th>STATUS</th></tr></thead><tbody>{vehicles.slice(0,5).map(v=><tr key={v.licensePlate}><td className="plate-cell">{v.licensePlate}</td><td>{v.wheelCount}-wheel</td><td className="mono-cell">{v.parkedInSpaceId ? v.parkedInSpaceId.slice(0,8)+"…" : "—"}</td><td><span className={`status-tag ${v.parkedInSpaceId?"status-occupied":"status-vacant"}`}>{v.parkedInSpaceId?"PARKED":"NOT PARKED"}</span></td></tr>)}</tbody></table></div> : <div className="empty-state compact-empty"><CarFront size={23}/><span>No vehicle records yet.</span></div>}
      </section>
    </div>
  );
}
function CheckCircle2Icon(props) { return <CircleParking {...props}/>; }