import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Toast from "./components/Toast";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Overview from "./pages/Overview";
import ParkingLayout from "./pages/ParkingLayout";
import SlotAllocation from "./pages/SlotAllocation";
import Vehicles from "./pages/Vehicles";
import ParkingHistory from "./pages/ParkingHistory";
import Settings from "./pages/Settings";
import { parkingApi } from "./services/parkingApi";

const routeMeta = {
  "/": ["Overview", "FACILITY // BRIEFING"],
  "/layout": ["Parking Layout", "DECK // INTERACTIVE"],
  "/allocate": ["Slot Allocation", "GATE // ENTRY & EXIT"],
  "/vehicles": ["Vehicle Management", "FLEET // REGISTRY"],
  "/history": ["Parking History", "LEDGER // SESSIONS"],
  "/settings": ["Settings", "SYSTEM // ACCESS"]
};

function ProtectedShell() {
  const { user, initializing } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [online, setOnline] = useState(true);

  const showToast = useCallback(next => {
    setToast(next);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    parkingApi
      .getParkingLots()
      .then(() => { if (active) setOnline(true); })
      .catch(() => { if (active) setOnline(false); });
    return () => { active = false; };
  }, [user, refreshKey]);

  const changed = useCallback(() => {
    setRefreshing(true);
    setRefreshKey(k => k + 1);
    setTimeout(() => setRefreshing(false), 550);
  }, []);

  if (initializing) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--paper)", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-muted)" }}>
        VERIFYING SESSION…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const [title, code] = routeMeta[location.pathname] || routeMeta["/"];

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="main-area">
        <Topbar
          title={title}
          code={code}
          onMenu={() => setMenuOpen(true)}
          onRefresh={changed}
          refreshing={refreshing}
          online={online}
        />

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Overview onToast={showToast} refreshKey={refreshKey} />} />
            <Route path="/layout" element={<ParkingLayout onToast={showToast} onChanged={changed} refreshKey={refreshKey} />} />
            <Route path="/allocate" element={<SlotAllocation onToast={showToast} onChanged={changed} refreshKey={refreshKey} />} />
            <Route path="/vehicles" element={<Vehicles onToast={showToast} onChanged={changed} refreshKey={refreshKey} />} />
            <Route path="/history" element={<ParkingHistory onToast={showToast} refreshKey={refreshKey} />} />
            <Route path="/settings" element={<Settings onToast={showToast} onChanged={changed} refreshKey={refreshKey} />} />
            {/* Redirect legacy paths cleanly */}
            <Route path="/spaces" element={<Navigate to="/layout" replace />} />
            <Route path="/park" element={<Navigate to="/allocate" replace />} />
            <Route path="/unpark" element={<Navigate to="/allocate" replace />} />
            <Route path="/configure" element={<Navigate to="/settings?tab=facilities" replace />} />
            <Route path="/lots" element={<Navigate to="/settings?tab=facilities" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} WHEELSLOT PARKING SYSTEMS</span>
          <span>WHEEL-BASED ALLOCATION ENGINE // JWT AUTHENTICATED</span>
        </footer>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

function PublicRoute({ children }) {
  const { user, initializing } = useAuth();
  if (initializing) return null;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="/*" element={<ProtectedShell />} />
      </Routes>
    </AuthProvider>
  );
}
