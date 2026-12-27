import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Building2, KeyRound, MapPin, Plus, Save, Shield, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatDateTime, formatTimeInput } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

const emptyLot = {
  name: "",
  description: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  latitude: "",
  longitude: "",
  contactNumber: "",
  openingTime: "",
  closingTime: "",
  active: true
};

export default function Settings({ onToast, onChanged, refreshKey }) {
  const { user, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const [tab, setTab] = useState(() =>
    isAdmin && (requestedTab === "users" || requestedTab === "facilities") ? requestedTab : "account"
  );

  // Account password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  // Admin: Users
  const [users, setUsers] = useState([]);
  const [usersBusy, setUsersBusy] = useState(false);

  // Admin: Facilities & Capacity
  const [lots, setLots] = useState([]);
  const [lotForm, setLotForm] = useState(emptyLot);
  const [editingLotId, setEditingLotId] = useState(null);
  const [capLotId, setCapLotId] = useState("");
  const [capCounts, setCapCounts] = useState({ 2: "0", 3: "0", 4: "0" });
  const [facBusy, setFacBusy] = useState(false);

  useEffect(() => {
    if (!isAdmin && tab !== "account") {
      setTab("account");
    }
  }, [isAdmin, tab]);

  useEffect(() => {
    if (isAdmin && (requestedTab === "users" || requestedTab === "facilities")) {
      setTab(requestedTab);
    }
  }, [requestedTab, isAdmin]);

  function switchTab(next) {
    setTab(next);
    setSearchParams({ tab: next });
  }

  async function loadAdminUsers() {
    if (!isAdmin) return;
    try {
      setUsers(await parkingApi.getUsers());
    } catch (err) {
      onToast?.({ type: "error", message: err.message });
    }
  }

  async function loadFacilities() {
    if (!isAdmin) return;
    try {
      const data = await parkingApi.getParkingLots();
      setLots(data);
      setCapLotId(prev => (data.some(l => l.id === prev) ? prev : data[0]?.id || ""));
    } catch (err) {
      onToast?.({ type: "error", message: err.message });
    }
  }

  useEffect(() => {
    if (tab === "users" && isAdmin) loadAdminUsers();
    if (tab === "facilities" && isAdmin) loadFacilities();
  }, [tab, isAdmin, refreshKey]);

  useEffect(() => {
    if (!capLotId || !isAdmin) return;
    parkingApi
      .getLotSpaces(capLotId)
      .then(spaces => {
        setCapCounts({
          2: String(spaces.filter(s => Number(s.wheelCategory) === 2).length),
          3: String(spaces.filter(s => Number(s.wheelCategory) === 3).length),
          4: String(spaces.filter(s => Number(s.wheelCategory) === 4).length)
        });
      })
      .catch(() => {});
  }, [capLotId, isAdmin, refreshKey]);

  async function handleChangePassword(e) {
    e.preventDefault();
    if (!currentPassword) return onToast({ type: "error", message: "Enter your current password." });
    if (newPassword.length < 8) return onToast({ type: "error", message: "New password must be at least 8 characters." });
    if (newPassword !== confirmPassword) return onToast({ type: "error", message: "New passwords do not match." });
    setPwBusy(true);
    try {
      await parkingApi.changePassword({ currentPassword, newPassword });
      onToast({ type: "success", message: "Password updated successfully." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setPwBusy(false);
    }
  }

  async function handleUserRole(u) {
    const nextRole = u.role === "ADMIN" ? "USER" : "ADMIN";
    setUsersBusy(true);
    try {
      await parkingApi.updateUserRole(u.id, nextRole);
      onToast({ type: "success", message: `${u.fullName} is now ${nextRole}.` });
      await loadAdminUsers();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setUsersBusy(false);
    }
  }

  async function handleUserStatus(u) {
    setUsersBusy(true);
    try {
      await parkingApi.updateUserStatus(u.id, !u.active);
      onToast({ type: "success", message: `${u.fullName} ${u.active ? "deactivated" : "activated"}.` });
      await loadAdminUsers();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setUsersBusy(false);
    }
  }

  function startEditLot(lot) {
    setEditingLotId(lot.id);
    setLotForm({
      name: lot.name ?? "",
      description: lot.description ?? "",
      address: lot.address ?? "",
      city: lot.city ?? "",
      state: lot.state ?? "",
      postalCode: lot.postalCode ?? "",
      latitude: lot.latitude ?? "",
      longitude: lot.longitude ?? "",
      contactNumber: lot.contactNumber ?? "",
      openingTime: formatTimeInput(lot.openingTime),
      closingTime: formatTimeInput(lot.closingTime),
      active: Boolean(lot.active)
    });
  }

  async function saveLot(e) {
    e.preventDefault();
    setFacBusy(true);
    const payload = {
      name: lotForm.name,
      description: lotForm.description,
      address: lotForm.address,
      city: lotForm.city,
      state: lotForm.state,
      postalCode: lotForm.postalCode,
      contactNumber: lotForm.contactNumber,
      latitude: lotForm.latitude === "" ? null : Number(lotForm.latitude),
      longitude: lotForm.longitude === "" ? null : Number(lotForm.longitude),
      openingTime: lotForm.openingTime || null,
      closingTime: lotForm.closingTime || null,
      active: Boolean(lotForm.active)
    };
    try {
      if (editingLotId) {
        await parkingApi.updateParkingLot(editingLotId, payload);
      } else {
        await parkingApi.createParkingLot(payload);
      }
      onToast({ type: "success", message: `Facility ${editingLotId ? "updated" : "created"}.` });
      setEditingLotId(null);
      setLotForm(emptyLot);
      onChanged?.();
      await loadFacilities();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setFacBusy(false);
    }
  }

  async function toggleLot(lot) {
    try {
      const updated = await parkingApi.updateParkingLotStatus(lot.id, !lot.active);
      if (editingLotId === lot.id) setLotForm(prev => ({ ...prev, active: Boolean(updated.active) }));
      onToast({ type: "success", message: `${lot.name} ${lot.active ? "deactivated" : "activated"}.` });
      onChanged?.();
      await loadFacilities();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    }
  }

  async function saveCapacity(e) {
    e.preventDefault();
    if (!capLotId) return;
    const raw = [2, 3, 4].map(w => ({ wheelCategory: w, value: String(capCounts[w] ?? "").trim() }));
    if (raw.some(x => x.value === "")) {
      return onToast({ type: "error", message: "Enter a count for all three wheel categories." });
    }
    const payload = raw.map(x => ({ wheelCategory: x.wheelCategory, count: Number(x.value) }));
    if (payload.some(x => !Number.isInteger(x.count) || x.count < 0)) {
      return onToast({ type: "error", message: "Use non-negative whole numbers." });
    }
    setFacBusy(true);
    try {
      await parkingApi.configureLotParking(capLotId, payload);
      onToast({ type: "success", message: "Bay capacity saved successfully." });
      onChanged?.();
      await loadFacilities();
    } catch (err) {
      onToast({ type: "error", message: err.message });
    } finally {
      setFacBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-header-kicker">Account & Administration</div>
          <h2>Settings</h2>
          <p>Manage your credentials{isAdmin ? ", operator accounts, facilities, and bay capacities." : "."}</p>
        </div>

        <div className="seg-tabs">
          <button className={`seg-tab ${tab === "account" ? "active" : ""}`} onClick={() => switchTab("account")}>
            <KeyRound size={14} /> Account
          </button>
          {isAdmin && (
            <>
              <button className={`seg-tab ${tab === "facilities" ? "active" : ""}`} onClick={() => switchTab("facilities")}>
                <Building2 size={14} /> Facilities & Capacity
              </button>
              <button className={`seg-tab ${tab === "users" ? "active" : ""}`} onClick={() => switchTab("users")}>
                <Users size={14} /> Users
              </button>
            </>
          )}
        </div>
      </div>

      {tab === "account" && (
        <div className="dual-grid">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Profile Information</h3>
                <p>Active authenticated session details.</p>
              </div>
              <span className={`role-chip ${isAdmin ? "admin" : ""}`}>{user?.role}</span>
            </div>
            <div className="panel-pad" style={{ display: "grid", gap: 12 }}>
              <div className="inspector-kv">
                <div>
                  <small>Full Name</small>
                  <strong>{user?.fullName || "—"}</strong>
                </div>
                <div>
                  <small>Email</small>
                  <strong className="mono" style={{ fontSize: 11.5 }}>{user?.email || "—"}</strong>
                </div>
                <div>
                  <small>Access Role</small>
                  <strong>{user?.role}</strong>
                </div>
                <div>
                  <small>Member Since</small>
                  <strong>{formatDateTime(user?.createdAt)}</strong>
                </div>
              </div>
              <div className="alert alert-warn" style={{ marginTop: 4 }}>
                <Shield size={15} style={{ flex: "none" }} />
                <span>
                  {isAdmin
                    ? "ADMIN accounts can configure facilities, slots, reservations, and manage users."
                    : "USER accounts can view live availability, manage personal vehicles, and review own sessions."}
                </span>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Change Password</h3>
                <p>Verified and re-hashed with BCrypt on the backend.</p>
              </div>
            </div>
            <form onSubmit={handleChangePassword} className="panel-pad" style={{ display: "grid", gap: 14 }}>
              <div className="field">
                <label htmlFor="pw-current">Current Password</label>
                <input
                  id="pw-current"
                  type="password"
                  className="input"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="pw-new">New Password</label>
                <input
                  id="pw-new"
                  type="password"
                  className="input"
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="pw-confirm">Confirm New Password</label>
                <input
                  id="pw-confirm"
                  type="password"
                  className="input"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <button className="btn btn-primary" disabled={pwBusy}>
                <Save size={15} /> {pwBusy ? "Updating…" : "Update Password"}
              </button>
            </form>
          </section>
        </div>
      )}

      {tab === "facilities" && isAdmin && (
        <div style={{ display: "grid", gap: 18 }}>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Configure Bay Capacity</h3>
                <p>Set exact 2W, 3W, and 4W slot counts for an active facility.</p>
              </div>
              <select className="select" style={{ width: 240 }} value={capLotId} onChange={e => setCapLotId(e.target.value)}>
                {lots.map(l => (
                  <option key={l.id} value={l.id}>{l.name}{!l.active ? " (Inactive)" : ""}</option>
                ))}
              </select>
            </div>
            <form onSubmit={saveCapacity} className="panel-pad" style={{ display: "grid", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                {[
                  [2, "Zone A · 2-Wheeler"],
                  [3, "Zone B · 3-Wheeler"],
                  [4, "Zone C · 4-Wheeler"]
                ].map(([w, lbl]) => (
                  <div className="field" key={w}>
                    <label>{lbl}</label>
                    <input
                      type="number"
                      min="0"
                      max="5000"
                      className="input mono"
                      value={capCounts[w]}
                      onChange={e => setCapCounts(prev => ({ ...prev, [w]: e.target.value }))}
                      required
                    />
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  Occupied and reserved bays are protected from accidental deletion.
                </span>
                <button className="btn btn-primary" disabled={facBusy || !capLotId}>
                  <Save size={15} /> Save Capacity
                </button>
              </div>
            </form>
          </section>

          <div className="dual-grid">
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h3>{editingLotId ? "Edit Facility" : "Create Facility"}</h3>
                  <p>Add or update WheelSlot parking locations.</p>
                </div>
              </div>
              <form onSubmit={saveLot} className="panel-pad" style={{ display: "grid", gap: 12 }}>
                <div className="field">
                  <label>Facility Name</label>
                  <input className="input" required value={lotForm.name} onChange={e => setLotForm({ ...lotForm, name: e.target.value })} />
                </div>
                <div className="field">
                  <label>Address</label>
                  <input className="input" required value={lotForm.address} onChange={e => setLotForm({ ...lotForm, address: e.target.value })} />
                </div>
                <div className="field-row">
                  <div className="field">
                    <label>City</label>
                    <input className="input" value={lotForm.city} onChange={e => setLotForm({ ...lotForm, city: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Contact</label>
                    <input className="input" value={lotForm.contactNumber} onChange={e => setLotForm({ ...lotForm, contactNumber: e.target.value })} />
                  </div>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label>Latitude</label>
                    <input className="input mono" type="number" step="any" min="-90" max="90" value={lotForm.latitude} onChange={e => setLotForm({ ...lotForm, latitude: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Longitude</label>
                    <input className="input mono" type="number" step="any" min="-180" max="180" value={lotForm.longitude} onChange={e => setLotForm({ ...lotForm, longitude: e.target.value })} />
                  </div>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label>Opening Time</label>
                    <input className="input" type="time" value={lotForm.openingTime} onChange={e => setLotForm({ ...lotForm, openingTime: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>Closing Time</label>
                    <input className="input" type="time" value={lotForm.closingTime} onChange={e => setLotForm({ ...lotForm, closingTime: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label>Notes</label>
                  <textarea className="textarea" value={lotForm.description} onChange={e => setLotForm({ ...lotForm, description: e.target.value })} />
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                  {editingLotId && (
                    <button type="button" className="btn btn-outline" onClick={() => { setEditingLotId(null); setLotForm(emptyLot); }}>
                      Cancel
                    </button>
                  )}
                  <button className="btn btn-primary" disabled={facBusy}>
                    {editingLotId ? <Save size={15} /> : <Plus size={15} />}
                    {editingLotId ? "Update Facility" : "Create Facility"}
                  </button>
                </div>
              </form>
            </section>

            <section className="panel">
              <div className="panel-head">
                <div>
                  <h3>Facilities ({lots.length})</h3>
                  <p>Activate, deactivate, or edit locations.</p>
                </div>
              </div>
              <div className="panel-pad facility-list">
                {lots.map(lot => (
                  <div className={`facility-item ${lot.active ? "" : "inactive"}`} key={lot.id}>
                    <div className="facility-item-head">
                      <strong>{lot.name}</strong>
                      <span className={`status-badge ${lot.active ? "available" : "reserved"}`}>
                        <i className="status-dot" />
                        {lot.active ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <div className="facility-meta">
                      <span><MapPin size={13} />{lot.address}{lot.city ? `, ${lot.city}` : ""}</span>
                      <span className="mono">{lot.availableSpaces} open / {lot.totalSpaces} total</span>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => startEditLot(lot)}>Edit</button>
                      <button
                        className={`btn btn-sm ${lot.active ? "btn-danger" : "btn-dark"}`}
                        onClick={() => toggleLot(lot)}
                      >
                        {lot.active ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === "users" && isAdmin && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>User Accounts ({users.length})</h3>
              <p>Promote/demote roles and suspend accounts. You cannot demote or deactivate yourself.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const isSelf = u.id === user?.id;
                  return (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600, color: "var(--ink-900)" }}>
                        {u.fullName}{isSelf ? " (you)" : ""}
                      </td>
                      <td className="mono" style={{ fontSize: 11.5 }}>{u.email}</td>
                      <td>
                        <span className={`role-chip ${u.role === "ADMIN" ? "admin" : ""}`}>{u.role}</span>
                      </td>
                      <td>
                        <span className={`status-badge ${u.active ? "available" : "danger"}`}>
                          <i className="status-dot" />
                          {u.active ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="mono" style={{ color: "var(--text-secondary)" }}>{formatDateTime(u.createdAt)}</td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <button
                            className="btn btn-outline btn-sm"
                            disabled={usersBusy || (isSelf && u.role === "ADMIN")}
                            onClick={() => handleUserRole(u)}
                          >
                            Make {u.role === "ADMIN" ? "USER" : "ADMIN"}
                          </button>
                          <button
                            className={`btn btn-sm ${u.active ? "btn-danger" : "btn-dark"}`}
                            disabled={usersBusy || isSelf}
                            onClick={() => handleUserStatus(u)}
                          >
                            {u.active ? "Disable" : "Enable"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
