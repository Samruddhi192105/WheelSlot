import { useEffect, useState } from "react";
import { CircleParking, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import ParkingGrid from "../components/ParkingGrid";
import { parkingApi } from "../services/parkingApi";

export default function ParkingSpaces({ refreshKey, onToast }) {
  const [searchParams] = useSearchParams();
  const [lots,setLots]=useState([]); const [lotId,setLotId]=useState(""); const [spaces,setSpaces]=useState([]); const [loading,setLoading]=useState(true);
  useEffect(()=>{parkingApi.getParkingLots().then(data=>{setLots(data);const requestedId=searchParams.get("lotId");setLotId(data.some(lot=>lot.id===requestedId)?requestedId:data[0]?.id||"");}).catch(e=>onToast({type:"error",message:e.message}));},[]);
  async function load(id=lotId){if(!id){setLoading(false);setSpaces([]);return;}setLoading(true);try{setSpaces(await parkingApi.getLotSpaces(id));}catch(e){onToast({type:"error",message:e.message});}finally{setLoading(false);}}
  useEffect(()=>{load(lotId);},[lotId,refreshKey]);
  return <div className="page-stack"><section className="page-intro"><div className="eyebrow">FLOOR PLAN</div><h2>Parking spaces</h2><p>View configured slots and live occupancy for a selected facility.</p></section><section className="panel"><div className="panel-heading"><div><h3><CircleParking size={18}/> Live space map</h3><p className="panel-description">Green indicates available; amber indicates occupied.</p></div><div className="lot-selector"><select value={lotId} onChange={e=>setLotId(e.target.value)}><option value="">Select a facility</option>{lots.map(lot=><option value={lot.id} key={lot.id}>{lot.name}</option>)}</select><button className="button button-secondary button-small" onClick={()=>load()} disabled={loading}><RefreshCw size={15} className={loading?"spin":""}/> Refresh</button></div></div>{loading?<div className="loading-line">Loading spaces…</div>:<ParkingGrid spaces={spaces}/>}</section></div>;
}