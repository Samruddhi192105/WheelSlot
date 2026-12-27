import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CircleParking,
  Clock,
  MapPin,
  Phone,
  Plus,
  Save,
  Settings2
} from "lucide-react";
import { formatTimeDisplay, pct } from "../utils/formatters";
import { parkingApi } from "../services/parkingApi";

const empty = {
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

export default function ParkingLots({ onToast, onChanged, refreshKey }) {
  const [lots, setLots] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      setLots(await parkingApi.getParkingLots());
    } catch (e) {
      setError(e.message);
      onToast?.({ type: "error", message: e.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [refreshKey]);

  const filteredLots = useMemo(() => {
    if (statusFilter === "ACTIVE") return lots.filter(l => l.active);
    if (statusFilter === "INACTIVE") return lots.filter(l => !l.active);
    return lots;
  }, [lots, statusFilter]);

  function edit(lot) {
    setEditing(lot.id);
    setForm({
      name: lot.name ?? "",
      description: lot.description ?? "",
      address: lot.address ?? "",
      city: lot.city ?? "",
      state: lot.state ?? "",
      postalCode: lot.postalCode ?? "",
      latitude: lot.latitude ?? "",
      longitude: lot.longitude ?? "",
      contactNumber: lot.contactNumber ?? "",
      openingTime: formatTimeDisplay(lot.openingTime),
      closingTime: formatTimeDisplay(lot.closingTime),
      active: Boolean(lot.active)
    });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      name: form.name,
      description: form.description,
      address: form.address,
      city: form.city,
      state: form.state,
      postalCode: form.postalCode,
      contactNumber: form.contactNumber,
      latitude: form.latitude === "" ? null : Number(form.latitude),
      longitude: form.longitude === "" ? null : Number(form.longitude),
      openingTime: form.openingTime || null,
      closingTime: form.closingTime || null,
      active: Boolean(form.active)
    };
    try {
      if (editing) {
        await parkingApi.updateParkingLot(editing, payload);
      } else {
        await parkingApi.createParkingLot(payload);
      }
      onToast({
        type: "success",
        message: `Parking facility ${editing ? "updated" : "created"} successfully.`
      });
      setForm(empty);
      setEditing(null);
      await load();
      onChanged();
    } catch (e) {
      onToast({ type: "error", message: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function toggle(lot) {
    try {
      const updated = await parkingApi.updateParkingLotStatus(lot.id, !lot.active);
      if (editing === lot.id) {
        setForm(prev => ({ ...prev, active: Boolean(updated.active) }));
      }
      onToast({
        type: "success",
        message: `${lot.name} ${lot.active ? "deactivated" : "activated"}.`
      });
      await load();
      onChanged();
    } catch (e) {
      onToast({ type: "error", message: e.message });
    }
  }

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> FACILITY NETWORK</div>
          <h2>Parking facilities</h2>
          <p>Create, edit, geolocate, and manage independent WheelSlot locations.</p>
        </div>
        <div className="filter-pills">
          {["ALL", "ACTIVE", "INACTIVE"].map(f => (
            <button
              key={f}
              className={`filter-pill ${statusFilter === f ? "active" : ""}`}
              onClick={() => setStatusFilter(f)}
            >
              {f === "ALL" ? "All" : f === "ACTIVE" ? "Active" : "Inactive"}
              <span className="pill-count">
                {f === "ALL"
                  ? lots.length
                  : f === "ACTIVE"
                    ? lots.filter(l => l.active).length
                    : lots.filter(l => !l.active).length}
              </span>
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="inline-alert">
          <strong>Could not load parking facilities.</strong> {error}
        </div>
      )}

      <div className="form-layout">
        <section className="panel form-panel">
          <div className={`form-title-icon ${editing ? "amber" : ""}`}>
            {editing ? <Building2 size={21} /> : <Plus size={22} />}
          </div>
          <div className="form-heading">
            <h3>{editing ? "Edit facility" : "Add new facility"}</h3>
            <p>{editing ? "Update location details and save changes." : "Register a new parking location in your network."}</p>
          </div>

          <form onSubmit={submit} className="form-fields">
            <label>
              Facility name
              <input
                required
                placeholder="e.g. Downtown Central Deck"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              Street address
              <input
                required
                placeholder="e.g. 42 MG Road, Camp"
                value={form.address}
                onChange={e => setForm({ ...form, address: e.target.value })}
              />
            </label>

            <div className="form-section-title">Location & map pin</div>
            <div className="field-row">
              <label>
                City
                <input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} />
              </label>
              <label>
                State
                <input value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} />
              </label>
            </div>
            <div className="field-row">
              <label>
                Postal code
                <input value={form.postalCode} onChange={e => setForm({ ...form, postalCode: e.target.value })} />
              </label>
              <label>
                Contact number
                <input value={form.contactNumber} onChange={e => setForm({ ...form, contactNumber: e.target.value })} />
              </label>
            </div>
            <div className="field-row">
              <label>
                Latitude (-90 to 90)
                <input
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  placeholder="18.5204"
                  value={form.latitude}
                  onChange={e => setForm({ ...form, latitude: e.target.value })}
                />
              </label>
              <label>
                Longitude (-180 to 180)
                <input
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  placeholder="73.8567"
                  value={form.longitude}
                  onChange={e => setForm({ ...form, longitude: e.target.value })}
                />
              </label>
            </div>

            <div className="form-section-title">Hours & notes</div>
            <div className="field-row">
              <label>
                Opening time
                <input
                  type="time"
                  value={form.openingTime}
                  onChange={e => setForm({ ...form, openingTime: e.target.value })}
                />
              </label>
              <label>
                Closing time
                <input
                  type="time"
                  value={form.closingTime}
                  onChange={e => setForm({ ...form, closingTime: e.target.value })}
                />
              </label>
            </div>
            <label>
              Description
              <textarea
                placeholder="Covered bays, EV charging, security camera coverage…"
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
              />
            </label>

            <div className="form-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  setEditing(null);
                  setForm(empty);
                }}
              >
                {editing ? "Cancel edit" : "Clear form"}
              </button>
              <button className="button button-primary" disabled={busy}>
                <Save size={16} />
                {busy ? "Saving…" : editing ? "Update facility" : "Create facility"}
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow">DIRECTORY</div>
              <h3>Registered locations ({filteredLots.length})</h3>
            </div>
          </div>

          {loading ? (
            <div className="loading-line">Loading facilities…</div>
          ) : filteredLots.length ? (
            <div className="lot-list">
              {filteredLots.map(lot => {
                const openPct = pct(lot.availableSpaces, lot.totalSpaces);
                const hasCoords = lot.latitude !== null && lot.longitude !== null;
                return (
                  <article className={`lot-card ${editing === lot.id ? "is-editing" : ""}`} key={lot.id}>
                    <div className="lot-card-head">
                      <div>
                        <div className="lot-card-title">
                          <strong>{lot.name}</strong>
                          <span className={`status-tag ${lot.active ? "status-vacant" : "status-occupied"}`}>
                            {lot.active ? "ACTIVE" : "INACTIVE"}
                          </span>
                        </div>
                      </div>
                      {hasCoords && <span className="subtle-chip cyan">MAPPED</span>}
                    </div>

                    <div className="lot-meta-line">
                      <span><MapPin size={13} />{lot.address}{lot.city ? `, ${lot.city}` : ""}</span>
                      {lot.contactNumber && <span><Phone size={13} />{lot.contactNumber}</span>}
                      {(lot.openingTime || lot.closingTime) && (
                        <span>
                          <Clock size={13} />
                          {formatTimeDisplay(lot.openingTime) || "—"} – {formatTimeDisplay(lot.closingTime) || "—"}
                        </span>
                      )}
                    </div>

                    <div className="lot-cap-row">
                      <div className="lot-cap-labels">
                        <strong>{lot.availableSpaces} open</strong>
                        <span>{lot.totalSpaces} total ({openPct}% free)</span>
                      </div>
                      <div className="bar-track">
                        <div
                          className={`bar-fill ${openPct === 0 && lot.totalSpaces > 0 ? "amber" : ""}`}
                          style={{ width: `${openPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="lot-actions">
                      <Link
                        to={`/spaces?lotId=${encodeURIComponent(lot.id)}`}
                        className="button button-secondary button-small"
                      >
                        <CircleParking size={13} /> Bays
                      </Link>
                      <Link
                        to="/configure"
                        className="button button-secondary button-small"
                      >
                        <Settings2 size={13} /> Capacity
                      </Link>
                      <button
                        className="button button-secondary button-small"
                        onClick={() => edit(lot)}
                      >
                        Edit
                      </button>
                      <button
                        className={`button button-small ${lot.active ? "button-danger" : "button-primary"}`}
                        onClick={() => toggle(lot)}
                      >
                        {lot.active ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <Building2 size={26} />
              <strong>No facilities match this filter</strong>
              <span>Create a facility on the left to get started.</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
