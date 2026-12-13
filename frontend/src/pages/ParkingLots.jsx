import { useEffect, useState } from "react";
import { Building2, MapPin, Plus, Save } from "lucide-react";
import { parkingApi } from "../services/parkingApi";

const empty = { name:"", description:"", address:"", city:"", state:"", postalCode:"", latitude:"", longitude:"", contactNumber:"", openingTime:"", closingTime:"", active:true };

export default function ParkingLots({ onToast, onChanged, refreshKey }) {
  const [lots,setLots] = useState([]);
  const [form,setForm] = useState(empty);
  const [editing,setEditing] = useState(null);
  const [busy,setBusy] = useState(false);

  async function load() {
    try { setLots(await parkingApi.getParkingLots()); } catch(e) { onToast?.({type:"error",message:e.message}); }
  }
  useEffect(()=>{load();},[refreshKey]);

  function edit(lot) {
    setEditing(lot.id);
    setForm({...lot, latitude:lot.latitude ?? "", longitude:lot.longitude ?? "", openingTime:lot.openingTime ?? "", closingTime:lot.closingTime ?? ""});
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      ...form,
      latitude: form.latitude === "" ? null : Number(form.latitude),
      longitude: form.longitude === "" ? null : Number(form.longitude),
      openingTime: form.openingTime || null,
      closingTime: form.closingTime || null
    };
    try {
      const result = editing ? await parkingApi.updateParkingLot(editing,payload) : await parkingApi.createParkingLot(payload);
      onToast({type:"success",message:`Parking facility ${editing?"updated":"created"} successfully.`});
      setForm(empty); setEditing(null); await load(); onChanged();
    } catch(e) { onToast({type:"error",message:e.message}); }
    finally { setBusy(false); }
  }
  async function toggle(lot) {
    try { await parkingApi.updateParkingLotStatus(lot.id,!lot.active); onToast({type:"success",message:`Facility ${lot.active?"deactivated":"activated"}.`}); await load(); onChanged(); }
    catch(e){onToast({type:"error",message:e.message});}
  }

  return <div className="page-stack">
    <section className="page-intro"><div className="eyebrow">FACILITY MANAGEMENT</div><h2>Parking facilities</h2><p>Create and manage independent parking locations.</p></section>
    <div className="form-layout">
      <section className="panel form-panel">
        <div className="form-heading"><h3>{editing?<><Building2 size={18}/> Edit facility</>:<><Plus size={18}/> Add facility</>}</h3></div>
        <form onSubmit={submit} className="form-fields">
          <label>Facility name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
          <label>Address<input required value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label>
          <div className="field-row"><label>City<input value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label><label>State<input value={form.state} onChange={e=>setForm({...form,state:e.target.value})}/></label></div>
          <div className="field-row"><label>Postal code<input value={form.postalCode} onChange={e=>setForm({...form,postalCode:e.target.value})}/></label><label>Contact number<input value={form.contactNumber} onChange={e=>setForm({...form,contactNumber:e.target.value})}/></label></div>
          <div className="field-row"><label>Latitude<input type="number" step="any" value={form.latitude} onChange={e=>setForm({...form,latitude:e.target.value})}/></label><label>Longitude<input type="number" step="any" value={form.longitude} onChange={e=>setForm({...form,longitude:e.target.value})}/></label></div>
          <div className="field-row"><label>Opening time<input type="time" value={form.openingTime} onChange={e=>setForm({...form,openingTime:e.target.value})}/></label><label>Closing time<input type="time" value={form.closingTime} onChange={e=>setForm({...form,closingTime:e.target.value})}/></label></div>
          <label>Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
          <div className="form-actions"><button type="button" className="button button-secondary" onClick={()=>{setEditing(null);setForm(empty);}}>Cancel</button><button className="button button-primary" disabled={busy}><Save size={16}/>{busy?"Saving…":editing?"Update facility":"Create facility"}</button></div>
        </form>
      </section>
      <section className="panel">
        <div className="panel-heading"><div><h3>Registered facilities</h3><p className="panel-description">{lots.length} locations</p></div></div>
        {lots.length ? <div className="lot-list">{lots.map(lot=><article className="lot-card" key={lot.id}><div><strong>{lot.name}</strong><span><MapPin size={13}/>{lot.address}</span><small>{lot.availableSpaces} available / {lot.totalSpaces} total</small></div><div className="lot-actions"><button className="button button-secondary button-small" onClick={()=>edit(lot)}>Edit</button><button className={`button button-small ${lot.active?"button-danger":"button-primary"}`} onClick={()=>toggle(lot)}>{lot.active?"Deactivate":"Activate"}</button></div></article>)}</div>:<div className="empty-state"><Building2 size={24}/><strong>No facilities yet</strong></div>}
      </section>
    </div>
  </div>;
}
