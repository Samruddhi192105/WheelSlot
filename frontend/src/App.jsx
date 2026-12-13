import { useEffect, useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Toast from "./components/Toast";
import Dashboard from "./pages/Dashboard";
import ParkingSpaces from "./pages/ParkingSpaces";
import ParkVehicle from "./pages/ParkVehicle";
import UnparkVehicle from "./pages/UnparkVehicle";
import ConfigureParking from "./pages/ConfigureParking";
import Vehicles from "./pages/Vehicles";
import ParkingLots from "./pages/ParkingLots";
import FindParking from "./pages/FindParking";

const pageInfo = {
  "/": ["Overview", "Your parking operation at a glance"],
  "/spaces": ["Parking spaces", "Inspect live space allocation"],
  "/park": ["Park a vehicle", "Create a new parking entry"],
  "/unpark": ["Release vehicle", "Complete a vehicle exit"],
  "/configure": ["Configuration", "Manage parking capacity"],
  "/vehicles": ["Vehicles", "Browse registered vehicles"],
  "/lots": ["Parking facilities", "Manage WheelSlot locations"],
  "/find": ["Find parking", "Discover nearby parking facilities"]
};

export default function App() {
  const [menuOpen,setMenuOpen]=useState(false);
  const [toast,setToast]=useState(null);
  const [refreshKey,setRefreshKey]=useState(0);
  const location=useLocation();
  const navigate=useNavigate();
  const [title,subtitle]=pageInfo[location.pathname]||pageInfo["/"];
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(null),4500);return()=>clearTimeout(timer);},[toast]);
  function changed(){setRefreshKey(k=>k+1);}

  return <div className="app-shell">
    <Sidebar open={menuOpen} onClose={()=>setMenuOpen(false)}/>
    <div className="main-area">
      <Topbar title={title} subtitle={subtitle} onMenu={()=>setMenuOpen(true)} onRefresh={changed} refreshing={false}/>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard onToast={setToast} refreshKey={refreshKey}/>}/>
          <Route path="/spaces" element={<ParkingSpaces onToast={setToast} refreshKey={refreshKey}/>}/>
          <Route path="/park" element={<ParkVehicle onToast={setToast} onChanged={changed}/>}/>
          <Route path="/unpark" element={<UnparkVehicle onToast={setToast} onChanged={changed}/>}/>
          <Route path="/configure" element={<ConfigureParking onToast={setToast} onChanged={changed} refreshKey={refreshKey}/>}/>
          <Route path="/vehicles" element={<Vehicles onToast={setToast} refreshKey={refreshKey}/>}/>
          <Route path="/lots" element={<ParkingLots onToast={setToast} onChanged={changed} refreshKey={refreshKey}/>}/>
          <Route path="/find" element={<FindParking onToast={setToast}/>}/>
          <Route path="*" element={<div className="panel"><h3>Page not found</h3><button className="button button-primary" onClick={()=>navigate("/")}>Back to overview</button></div>}/>
        </Routes>
        <footer className="app-footer"><span>© {new Date().getFullYear()} WheelSlot</span><span>SMART PARKING MANAGEMENT <i>•</i> LOCAL INSTANCE</span></footer>
      </main>
    </div>
    <Toast toast={toast} onClose={()=>setToast(null)}/>
  </div>;
}