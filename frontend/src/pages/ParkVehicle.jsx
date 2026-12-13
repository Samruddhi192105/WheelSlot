import { useEffect, useState } from "react";
import { CarFront, CheckCircle2, Info } from "lucide-react";
import { parkingApi } from "../services/parkingApi";

export default function ParkVehicle({ onToast, onChanged }) {
  const [plate,setPlate]=useState(""); const [wheels,setWheels]=useState("4"); const [lots,setLots]=useState([]); const [lotId,setLotId]=useState(""); const [busy,setBusy]=useState(false);
  useEffect(()=>{
    parkingApi.getParkingLots().then(data=>{
      const active=data.filter(l=>l.active);
      setLots(active);
      if(active.length)setLotId(active[0].id);
    }).catch(e=>onToast({type:"error",message:e.message}));
  },[]);
  async function submit(e){
    e.preventDefault();
    if(!plate.trim())return onToast({type:"error",message:"Enter a vehicle registration number."});
    if(!lotId)return onToast({type:"error",message:"Select a parking facility."});
    setBusy(true);
    try{
      const result=await parkingApi.parkVehicle({licensePlate:plate.trim().toUpperCase(),wheelCount:Number(wheels),parkingLotId:lotId});
      onToast({type:"success",message:result.slotNumber?`Vehicle parked at ${result.slotNumber} (${result.parkingLotName}).`:typeof result==="string"?result:"Vehicle parked successfully."});
      setPlate("");onChanged();
    }catch(err){onToast({type:"error",message:err.message});}
    finally{setBusy(false);}
  }
  return <div className="page-stack"><section className="page-intro"><div className="eyebrow">VEHICLE INTAKE</div><h2>Park a vehicle</h2><p>Assign a vehicle to the first available space in the selected facility.</p></section><div className="form-layout"><section className="panel form-panel"><div className="form-title-icon"><CarFront size={21}/></div><div className="form-heading"><h3>New parking entry</h3><p>Enter the vehicle details to find a matching space.</p></div><form onSubmit={submit} className="form-fields"><label>Parking facility<select value={lotId} onChange={e=>setLotId(e.target.value)}><option value="">Select a facility</option>{lots.map(lot=><option value={lot.id} key={lot.id}>{lot.name}</option>)}</select></label><label>Vehicle registration number<input value={plate} onChange={e=>setPlate(e.target.value.toUpperCase())} placeholder="e.g. MH12AB1234" maxLength={20} autoComplete="off"/></label><label>Vehicle wheel category<select value={wheels} onChange={e=>setWheels(e.target.value)}><option value="2">2 wheels — Motorcycle / scooter</option><option value="3">3 wheels — Auto rickshaw</option><option value="4">4 wheels — Car</option></select></label><button className="button button-primary button-wide" disabled={busy || !lots.length}>{busy?"Allocating space…":<><CarFront size={17}/> Confirm parking</>}</button></form></section><aside className="info-panel"><div className="info-icon"><Info size={19}/></div><h3>How allocation works</h3><p>WheelSlot checks the selected facility and wheel category, then assigns exactly one vacant matching space.</p><div className="info-rule"/><div className="info-point"><CheckCircle2 size={16}/><span>Only spaces in the selected facility are considered.</span></div><div className="info-point"><CheckCircle2 size={16}/><span>No-space and full-category errors are shown accurately.</span></div><div className="info-point"><CheckCircle2 size={16}/><span>Successful parking is saved transactionally to PostgreSQL.</span></div></aside></div></div>;
}