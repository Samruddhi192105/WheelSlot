import { useEffect, useState } from "react";
import { Save, Settings2, ShieldCheck } from "lucide-react";
import { parkingApi } from "../services/parkingApi";

export default function ConfigureParking({ onToast, onChanged, refreshKey }) {
  const [lots,setLots]=useState([]);
  const [lotId,setLotId]=useState("");
  const [counts,setCounts]=useState({2:"0",3:"0",4:"0"});
  const [busy,setBusy]=useState(false);

  useEffect(()=>{
    parkingApi.getParkingLots().then(data=>{
      setLots(data);
      if(data.length)setLotId(data[0].id);
    }).catch(e=>onToast({type:"error",message:e.message}));
  },[refreshKey]);

  useEffect(()=>{
    if(!lotId)return;
    parkingApi.getLotSpaces(lotId).then(spaces=>{
      setCounts({
        2:String(spaces.filter(s=>Number(s.wheelCategory)===2).length),
        3:String(spaces.filter(s=>Number(s.wheelCategory)===3).length),
        4:String(spaces.filter(s=>Number(s.wheelCategory)===4).length)
      });
    }).catch(e=>onToast({type:"error",message:e.message}));
  },[lotId,refreshKey]);

  async function submit(e){
    e.preventDefault();
    if(!lotId)return onToast({type:"error",message:"Select a parking facility."});
    const payload=[2,3,4].map(wheelCategory=>({wheelCategory,count:Number(counts[wheelCategory])}));
    if(payload.some(x=>!Number.isInteger(x.count)||x.count<0))
      return onToast({type:"error",message:"Enter valid non-negative whole numbers."});
    setBusy(true);
    try{
      const result=await parkingApi.configureLotParking(lotId,payload);
      onToast({type:"success",message:typeof result==="string"?result:"Parking spaces configured successfully."});
      onChanged();
    }catch(err){onToast({type:"error",message:err.message});}
    finally{setBusy(false);}
  }

  return <div className="page-stack">
    <section className="page-intro"><div className="eyebrow">SYSTEM SETTINGS</div><h2>Parking configuration</h2><p>Set facility-specific capacity for each wheel category.</p></section>
    <section className="panel config-panel">
      <div className="panel-heading"><div><h3><Settings2 size={18}/> Space capacity</h3><p className="panel-description">Values represent the desired total capacity for a selected facility.</p></div><span className="subtle-chip"><ShieldCheck size={13}/> BACKEND VALIDATED</span></div>
      <div className="lot-selector config-lot"><label>Parking facility<select value={lotId} onChange={e=>setLotId(e.target.value)}><option value="">Select a facility</option>{lots.map(lot=><option value={lot.id} key={lot.id}>{lot.name}</option>)}</select></label></div>
      <form onSubmit={submit}>
        <div className="config-grid">{[{w:2,name:"Two-wheelers",desc:"Motorcycles and scooters"},{w:3,name:"Three-wheelers",desc:"Auto rickshaws"},{w:4,name:"Four-wheelers",desc:"Cars and similar vehicles"}].map(item=><div className="config-item" key={item.w}><div className="config-wheel">{item.w}</div><div className="config-item-text"><strong>{item.name}</strong><span>{item.desc}</span></div><label className="number-field"><span>SPACES</span><input type="number" min="0" max="5000" value={counts[item.w]} onChange={e=>setCounts(c=>({...c,[item.w]:e.target.value}))}/></label></div>)}</div>
        <div className="config-warning"><span className="warning-mark">i</span> Reducing capacity below currently occupied spaces is rejected.</div>
        <div className="form-actions"><span>Changes are saved to the selected parking facility.</span><button className="button button-primary" disabled={busy}><Save size={16}/>{busy?"Saving…":"Save configuration"}</button></div>
      </form>
    </section>
  </div>;
}
