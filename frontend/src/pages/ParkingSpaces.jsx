import { useEffect, useState } from "react";
import { CircleParking, RefreshCw } from "lucide-react";
import ParkingGrid from "../components/ParkingGrid";
import { parkingApi } from "../services/parkingApi";

export default function ParkingSpaces({ refreshKey, onToast }) {
  const [spaces,setSpaces]=useState([]); const [loading,setLoading]=useState(true);
  async function load(){setLoading(true);try{setSpaces(await parkingApi.getSpaces());}catch(e){onToast({type:"error",message:e.message});}finally{setLoading(false);}}
  useEffect(()=>{load();},[refreshKey]);
  return <div className="page-stack"><section className="page-intro"><div className="eyebrow">FLOOR PLAN</div><h2>Parking spaces</h2><p>View every configured slot and its current occupancy status.</p></section><section className="panel"><div className="panel-heading"><div><h3><CircleParking size={18}/> Live space map</h3><p className="panel-description">Green indicates available; amber indicates occupied.</p></div><button className="button button-secondary button-small" onClick={load} disabled={loading}><RefreshCw size={15} className={loading?"spin":""}/> Refresh</button></div>{loading?<div className="loading-line">Loading spaces…</div>:<ParkingGrid spaces={spaces}/>}</section></div>;
}