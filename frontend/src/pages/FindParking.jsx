import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { Link } from "react-router-dom";
import {
  CarFront,
  CircleParking,
  Layers,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Search
} from "lucide-react";
import { parkingApi } from "../services/parkingApi";
import "leaflet/dist/leaflet.css";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const DARK_TILE_URL = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const STREET_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const searchCache = new Map();
let lastSearchAt = 0;

const managedIcon = L.divIcon({
  className: "facility-marker",
  html: '<span class="facility-marker-dot"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});
const fullIcon = L.divIcon({
  className: "facility-marker facility-marker-full",
  html: '<span class="facility-marker-dot"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});
const externalIcon = L.divIcon({
  className: "facility-marker facility-marker-external",
  html: '<span class="facility-marker-dot"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

function coordinatesFor(item) {
  if (
    item?.latitude === null || item?.latitude === undefined || item.latitude === "" ||
    item?.longitude === null || item?.longitude === undefined || item.longitude === ""
  ) return null;
  const lat = Number(item.latitude);
  const lng = Number(item.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng];
}

async function searchNominatim(query, location, restrictToViewbox) {
  const key = `${query.toLocaleLowerCase()}|${restrictToViewbox && location ? location.join(",") : ""}`;
  if (searchCache.has(key)) return searchCache.get(key);

  const delay = Math.max(0, 1000 - (Date.now() - lastSearchAt));
  if (delay) await new Promise(resolve => setTimeout(resolve, delay));

  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "8");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("q", query);
  if (restrictToViewbox && location) {
    const [lat, lng] = location;
    const span = 0.25;
    url.searchParams.set("viewbox", `${lng - span},${lat + span},${lng + span},${lat - span}`);
    url.searchParams.set("bounded", "1");
  }

  lastSearchAt = Date.now();
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`OpenStreetMap search failed (HTTP ${response.status}).`);
  const results = await response.json();
  if (!Array.isArray(results)) throw new Error("OpenStreetMap returned an unexpected search response.");
  searchCache.set(key, results);
  return results;
}

function SelectedMapView({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat !== null && lng !== null) {
      map.flyTo([lat, lng], Math.max(map.getZoom(), 14), { duration: 0.55 });
    }
  }, [map, lat, lng]);
  return null;
}

function UserLocationView({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat !== null && lng !== null) {
      map.flyTo([lat, lng], Math.max(map.getZoom(), 13), { duration: 0.55 });
    }
  }, [map, lat, lng]);
  return null;
}

function FacilityBounds({ positions, boundsKey }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 1) {
      map.fitBounds(positions, { padding: [34, 34], maxZoom: 13 });
    }
  }, [map, boundsKey]);
  return null;
}

export default function FindParking({ onToast, refreshKey }) {
  const [lots, setLots] = useState([]);
  const [selected, setSelected] = useState(null);
  const [selectedVacancy, setSelectedVacancy] = useState(null);
  const [externalPlaces, setExternalPlaces] = useState([]);
  const [query, setQuery] = useState("");
  const [mapStyle, setMapStyle] = useState("dark");
  const [showFilter, setShowFilter] = useState("ALL");
  const [userLocation, setUserLocation] = useState(null);
  const [locationMessage, setLocationMessage] = useState("");
  const [searchMessage, setSearchMessage] = useState("");
  const [loadingLots, setLoadingLots] = useState(true);
  const [lotsError, setLotsError] = useState("");
  const [searching, setSearching] = useState(false);
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    let active = true;
    setLotsError("");
    parkingApi
      .getParkingLots()
      .then(data => {
        if (!active) return;
        setLots(data);
        setSelected(prev => {
          if (!prev || prev.external) return prev;
          return data.find(lot => lot.id === prev.id) || null;
        });
      })
      .catch(error => { if (active) setLotsError(error.message); })
      .finally(() => { if (active) setLoadingLots(false); });
    return () => { active = false; };
  }, [refreshKey]);

  useEffect(() => {
    if (!selected?.id || selected.external) {
      setSelectedVacancy(null);
      return;
    }
    let active = true;
    parkingApi
      .getLotVacancy(selected.id)
      .then(data => { if (active) setSelectedVacancy(data || {}); })
      .catch(() => { if (active) setSelectedVacancy(null); });
    return () => { active = false; };
  }, [selected?.id, selected?.external, refreshKey]);

  const coordinateLots = useMemo(
    () => lots.map(lot => ({ lot, position: coordinatesFor(lot) })).filter(entry => entry.position),
    [lots]
  );

  const visibleCoordinateLots = useMemo(() => {
    if (showFilter === "OPEN") return coordinateLots.filter(({ lot }) => lot.availableSpaces > 0);
    if (showFilter === "FULL") return coordinateLots.filter(({ lot }) => lot.availableSpaces === 0);
    if (showFilter === "EXTERNAL") return [];
    return coordinateLots;
  }, [coordinateLots, showFilter]);

  const visibleExternal = showFilter === "OPEN" || showFilter === "FULL" ? [] : externalPlaces;

  const markerPositions = useMemo(() => coordinateLots.map(entry => entry.position), [coordinateLots]);
  const boundsKey = useMemo(() => markerPositions.map(p => `${p[0]},${p[1]}`).join("|"), [markerPositions]);
  const mapCenter = coordinateLots[0]?.position || userLocation || [18.5204, 73.8567];
  const selectedPosition = coordinatesFor(selected);
  const selectedLat = selectedPosition ? selectedPosition[0] : null;
  const selectedLng = selectedPosition ? selectedPosition[1] : null;
  const userLat = userLocation ? userLocation[0] : null;
  const userLng = userLocation ? userLocation[1] : null;

  const directionsUrl = selectedPosition
    ? userLocation
      ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${userLocation[0]},${userLocation[1]}%3B${selectedPosition[0]},${selectedPosition[1]}`
      : `https://www.openstreetmap.org/?mlat=${selectedPosition[0]}&mlon=${selectedPosition[1]}#map=16/${selectedPosition[0]}/${selectedPosition[1]}`
    : null;

  function locateUser() {
    setLocationMessage("");
    if (!navigator.geolocation) {
      setLocationMessage("This browser does not support location detection.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => {
        setUserLocation([position.coords.latitude, position.coords.longitude]);
        setLocationMessage("");
      },
      error => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? "Location permission denied. You can still browse facilities and search by area."
            : error.code === error.TIMEOUT
              ? "Location detection timed out. Please try again."
              : "Your location is unavailable. You can still search by area.";
        setLocationMessage(message);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  async function searchPlaces(event) {
    event.preventDefault();
    const trimmedQuery = query.trim();
    const searchTerm = trimmedQuery ? `parking ${trimmedQuery}` : userLocation ? "parking" : "";
    if (!searchTerm) {
      setSearchMessage("Enter an area to search, or allow location access to search nearby.");
      return;
    }
    setSearching(true);
    setSearchMessage("");
    try {
      const results = await searchNominatim(searchTerm, userLocation, !trimmedQuery);
      const places = results
        .map(result => ({
          external: true,
          id: result.place_id,
          name: result.name || result.display_name?.split(",")[0] || "Unverified parking place",
          address: result.display_name || "Address not provided",
          latitude: Number(result.lat),
          longitude: Number(result.lon)
        }))
        .filter(place => coordinatesFor(place));
      setExternalPlaces(places);
      setSelected(null);
      if (!places.length) setSearchMessage("No external results found for that area.");
    } catch (error) {
      setSearchMessage(`${error.message} WheelSlot facility data is still available.`);
    } finally {
      setSearching(false);
    }
  }

  async function refreshSelected() {
    if (!selected?.id || selected.external) return;
    try {
      const [updatedLot, vac] = await Promise.all([
        parkingApi.getParkingLot(selected.id),
        parkingApi.getLotVacancy(selected.id)
      ]);
      setLots(current => current.map(lot => (lot.id === updatedLot.id ? updatedLot : lot)));
      setSelected(updatedLot);
      setSelectedVacancy(vac || {});
    } catch (error) {
      onToast?.({ type: "error", message: error.message });
    }
  }

  const occupiedSpaces =
    selected && !selected.external
      ? Math.max(0, selected.totalSpaces - selected.availableSpaces)
      : null;

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> MAP EXPLORER</div>
          <h2>Find parking</h2>
          <p>Live WheelSlot facilities with real-time bay counts plus nearby OpenStreetMap discovery.</p>
        </div>
        <button
          className="button button-secondary"
          type="button"
          onClick={() => {
            setTileError(false);
            setMapStyle(prev => (prev === "dark" ? "street" : "dark"));
          }}
        >
          <Layers size={15} /> {mapStyle === "dark" ? "Street layer" : "Dark layer"}
        </button>
      </section>

      {lotsError && <div className="inline-alert"><strong>Could not load WheelSlot facilities.</strong> {lotsError}</div>}
      {locationMessage && <div className="inline-alert">{locationMessage}</div>}

      <form className="find-search" onSubmit={searchPlaces}>
        <Search size={17} aria-hidden="true" />
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Search parking by area (e.g. Pune, Downtown, Airport)…"
          aria-label="Search external parking places by area"
        />
        <button className="button button-secondary button-small" type="button" onClick={locateUser}>
          <LocateFixed size={14} /> My location
        </button>
        <button className="button button-primary button-small" disabled={searching}>
          {searching ? "Searching…" : "Search"}
        </button>
      </form>

      {searchMessage && <div className="inline-alert">{searchMessage}</div>}

      <div className="map-toolbar">
        <div className="filter-pills">
          {[
            ["ALL", "All markers"],
            ["OPEN", "Available now"],
            ["FULL", "Full"],
            ["EXTERNAL", `External (${externalPlaces.length})`]
          ].map(([key, label]) => (
            <button
              key={key}
              className={`filter-pill ${showFilter === key ? "active" : ""}`}
              onClick={() => setShowFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="map-legend">
          <span><i />Open WheelSlot</span>
          <span><i className="legend-full" />Full</span>
          <span><i className="legend-external" />External OSM</span>
        </div>
      </div>

      <div className="map-layout">
        <div className="leaflet-map-frame">
          {loadingLots ? (
            <div className="loading-line">Loading map & facilities…</div>
          ) : (
            <MapContainer
              center={mapCenter}
              zoom={coordinateLots.length ? 12 : 4}
              scrollWheelZoom
              className="leaflet-map"
            >
              <TileLayer
                key={mapStyle}
                attribution={
                  mapStyle === "dark"
                    ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
                }
                url={mapStyle === "dark" ? DARK_TILE_URL : STREET_TILE_URL}
                eventHandlers={{ tileerror: () => setTileError(true) }}
              />
              <SelectedMapView lat={selectedLat} lng={selectedLng} />
              <UserLocationView lat={userLat} lng={userLng} />
              <FacilityBounds positions={markerPositions} boundsKey={boundsKey} />
              {visibleCoordinateLots.map(({ lot, position }) => (
                <Marker
                  key={lot.id}
                  position={position}
                  icon={lot.availableSpaces > 0 ? managedIcon : fullIcon}
                  eventHandlers={{ click: () => setSelected(lot) }}
                />
              ))}
              {visibleExternal.map(place => (
                <Marker
                  key={`external-${place.id}`}
                  position={coordinatesFor(place)}
                  icon={externalIcon}
                  eventHandlers={{ click: () => setSelected(place) }}
                />
              ))}
              {userLocation && (
                <CircleMarker
                  center={userLocation}
                  radius={8}
                  pathOptions={{ color: "#ffffff", weight: 2.5, fillColor: "#38e8ff", fillOpacity: 1 }}
                />
              )}
            </MapContainer>
          )}
        </div>

        <aside className="panel map-details">
          {selected ? (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div className="eyebrow">
                  {selected.external ? "EXTERNAL RESULT" : "WHEELSLOT FACILITY"}
                </div>
                <button
                  className="button button-secondary button-small"
                  onClick={() => setSelected(null)}
                >
                  All lots
                </button>
              </div>
              <h3>{selected.name}</h3>
              <p className="map-address">
                <MapPin size={15} style={{ flex: "none", marginTop: 2 }} />
                {selected.address}
              </p>

              {selected.external ? (
                <>
                  <div className="inline-alert">
                    External OpenStreetMap location, not managed by WheelSlot. Live bay counts are unavailable.
                  </div>
                  {directionsUrl && (
                    <a className="button button-cyan" href={directionsUrl} target="_blank" rel="noreferrer">
                      <Navigation size={15} /> Open directions
                    </a>
                  )}
                </>
              ) : (
                <>
                  <div>
                    <span className={`facility-status ${selected.active ? "" : "inactive"}`}>
                      {selected.active ? "ACTIVE FACILITY" : "INACTIVE FACILITY"}
                    </span>
                  </div>

                  <div className="lot-availability">
                    <span><strong>{selected.totalSpaces}</strong>Total</span>
                    <span><strong>{selected.availableSpaces}</strong>Open</span>
                    <span><strong>{occupiedSpaces}</strong>Used</span>
                  </div>

                  {selectedVacancy && (
                    <div className="mini-cat-strip">
                      {[2, 3, 4].map(w => (
                        <div className="mini-cat-box" key={w}>
                          <small>{w}W OPEN</small>
                          <strong>{Number(selectedVacancy[w] ?? 0)}</strong>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="map-actions">
                    {selected.active && (
                      <Link
                        className="button button-primary"
                        to={`/park?lotId=${encodeURIComponent(selected.id)}`}
                      >
                        <CarFront size={15} /> Park here
                      </Link>
                    )}
                    <Link
                      className="button button-secondary"
                      to={`/spaces?lotId=${encodeURIComponent(selected.id)}`}
                    >
                      <CircleParking size={15} /> View parking deck
                    </Link>
                    {directionsUrl && (
                      <a className="button button-cyan" href={directionsUrl} target="_blank" rel="noreferrer">
                        <Navigation size={15} />
                        {userLocation ? "Route from my location" : "Open on OpenStreetMap"}
                      </a>
                    )}
                    <button className="button button-secondary button-small" onClick={refreshSelected}>
                      <RefreshCw size={13} /> Refresh availability
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div>
                <div className="eyebrow">WHEELSLOT NETWORK</div>
                <h3>Facilities ({lots.length})</h3>
              </div>
              {lots.length ? (
                <div className="map-lot-list">
                  {lots.map(lot => (
                    <button key={lot.id} className="map-lot-item" onClick={() => setSelected(lot)}>
                      <div style={{ minWidth: 0 }}>
                        <strong>{lot.name}</strong>
                        <small>{lot.address}{coordinatesFor(lot) ? "" : " · No coordinates"}</small>
                      </div>
                      <span className={`map-lot-open ${lot.availableSpaces === 0 ? "full" : ""}`}>
                        {lot.availableSpaces}/{lot.totalSpaces}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <CircleParking size={24} />
                  <strong>No facilities yet</strong>
                  <span>Add a facility in Facilities to pin it here.</span>
                </div>
              )}
            </>
          )}

          {coordinateLots.length < lots.length && !loadingLots && (
            <div className="coordinate-warning">
              {lots.length - coordinateLots.length} WheelSlot{" "}
              {lots.length - coordinateLots.length === 1 ? "facility has" : "facilities have"} no coordinates yet.
              Add latitude & longitude in Facilities to show on map.
            </div>
          )}
        </aside>
      </div>

      {tileError && (
        <div className="inline-alert">
          Map tiles could not be loaded right now. Check your connection or switch between Dark and Street layers.
        </div>
      )}
      <p className="map-service-note">
        Map data &copy; OpenStreetMap contributors &amp; CARTO. External results come from the public Nominatim service.
      </p>
    </div>
  );
}
