import { useEffect, useMemo, useState } from "react";
import { CircleMarker, MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { Link } from "react-router-dom";
import { CircleParking, MapPin, Navigation, Search, LocateFixed } from "lucide-react";
import { parkingApi } from "../services/parkingApi";
import "leaflet/dist/leaflet.css";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const OSM_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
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
  iconSize: [22, 22],
  iconAnchor: [11, 11]
});

function coordinatesFor(item) {
  if (item?.latitude === null || item?.latitude === undefined || item.latitude === "" ||
      item?.longitude === null || item?.longitude === undefined || item.longitude === "") return null;
  const lat = Number(item.latitude);
  const lng = Number(item.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng];
}

async function searchNominatim(query, location) {
  const key = `${query.toLocaleLowerCase()}|${location ? location.join(",") : ""}`;
  if (searchCache.has(key)) return searchCache.get(key);

  const delay = Math.max(0, 1000 - (Date.now() - lastSearchAt));
  if (delay) await new Promise(resolve => setTimeout(resolve, delay));

  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "8");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("q", query);
  if (location) {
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

function SelectedMapView({ selectedPosition }) {
  const map = useMap();
  useEffect(() => {
    if (selectedPosition) map.flyTo(selectedPosition, Math.max(map.getZoom(), 14), { duration: 0.5 });
  }, [map, selectedPosition]);
  return null;
}

function UserLocationView({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, Math.max(map.getZoom(), 13), { duration: 0.5 });
  }, [map, position]);
  return null;
}

function FacilityBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 1) {
      map.fitBounds(positions, { padding: [28, 28], maxZoom: 13 });
    }
  }, [map, positions]);
  return null;
}

export default function FindParking({ onToast }) {
  const [lots, setLots] = useState([]);
  const [selected, setSelected] = useState(null);
  const [externalPlaces, setExternalPlaces] = useState([]);
  const [query, setQuery] = useState("");
  const [userLocation, setUserLocation] = useState(null);
  const [locationMessage, setLocationMessage] = useState("");
  const [searchMessage, setSearchMessage] = useState("");
  const [loadingLots, setLoadingLots] = useState(true);
  const [lotsError, setLotsError] = useState("");
  const [searching, setSearching] = useState(false);
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    let active = true;
    parkingApi.getParkingLots()
      .then(data => { if (active) setLots(data); })
      .catch(error => { if (active) setLotsError(error.message); })
      .finally(() => { if (active) setLoadingLots(false); });
    return () => { active = false; };
  }, []);

  const coordinateLots = useMemo(() => lots
    .map(lot => ({ lot, position: coordinatesFor(lot) }))
    .filter(entry => entry.position), [lots]);
  const markerPositions = useMemo(() => coordinateLots.map(entry => entry.position), [coordinateLots]);
  const mapCenter = coordinateLots[0]?.position || userLocation || [20, 0];
  const selectedPosition = coordinatesFor(selected);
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
        const message = error.code === error.PERMISSION_DENIED
          ? "Location permission was denied. You can still browse facilities and search by area."
          : error.code === error.TIMEOUT
            ? "Location detection timed out. Please try again."
            : "Your location is unavailable. You can still browse facilities and search by area.";
        setLocationMessage(message);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  async function searchPlaces(event) {
    event.preventDefault();
    const searchTerm = query.trim() ? `parking ${query.trim()}` : userLocation ? "parking" : "";
    if (!searchTerm) {
      setSearchMessage("Enter an area to search, or allow location access to search nearby.");
      return;
    }
    setSearching(true);
    setSearchMessage("");
    try {
      const results = await searchNominatim(searchTerm, userLocation);
      const places = results.map(result => ({
        external: true,
        id: result.place_id,
        name: result.name || result.display_name?.split(",")[0] || "Unverified parking place",
        address: result.display_name || "Address not provided",
        latitude: Number(result.lat),
        longitude: Number(result.lon)
      })).filter(place => coordinatesFor(place));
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
      const updatedLot = await parkingApi.getParkingLot(selected.id);
      setLots(current => current.map(lot => lot.id === updatedLot.id ? updatedLot : lot));
      setSelected(updatedLot);
    } catch (error) {
      onToast?.({ type: "error", message: error.message });
    }
  }

  const occupiedSpaces = selected && !selected.external
    ? Math.max(0, selected.totalSpaces - selected.availableSpaces)
    : null;

  return <div className="page-stack">
    <section className="page-intro">
      <div className="eyebrow">LOCATION DISCOVERY</div>
      <h2>Find parking</h2>
      <p>WheelSlot markers and availability come from your parking database.</p>
    </section>

    {lotsError && <div className="inline-alert"><strong>Could not load WheelSlot facilities.</strong> {lotsError}</div>}
    {locationMessage && <div className="inline-alert">{locationMessage}</div>}

    <form className="find-search" onSubmit={searchPlaces}>
      <Search size={17} aria-hidden="true"/>
      <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search parking by area (e.g. Pune)" aria-label="Search external parking places by area"/>
      <button className="button button-secondary" type="button" onClick={locateUser}><LocateFixed size={15}/>My location</button>
      <button className="button button-primary" disabled={searching}>{searching ? "Searching…" : "Search"}</button>
    </form>
    {searchMessage && <div className="inline-alert">{searchMessage}</div>}
    <div className="map-legend">
      <span><i className="legend-managed"/>WheelSlot facility</span>
      <span><i className="legend-full"/>No available spaces</span>
      <span><i className="legend-external"/>External search result</span>
    </div>

    <div className="map-layout">
      <div className="leaflet-map-frame">
        {loadingLots ? <div className="loading-line">Loading facilities…</div> : <MapContainer
          center={mapCenter}
          zoom={coordinateLots.length ? 12 : 2}
          scrollWheelZoom
          className="leaflet-map"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
            url={OSM_TILE_URL}
            eventHandlers={{ tileerror: () => setTileError(true) }}
          />
          <SelectedMapView selectedPosition={selectedPosition}/>
          <UserLocationView position={userLocation}/>
          <FacilityBounds positions={markerPositions}/>
          {coordinateLots.map(({ lot, position }) => (
            <Marker
              key={lot.id}
              position={position}
              icon={lot.availableSpaces > 0 ? managedIcon : fullIcon}
              eventHandlers={{ click: () => setSelected(lot) }}
            />
          ))}
          {externalPlaces.map(place => (
            <Marker
              key={`external-${place.id}`}
              position={coordinatesFor(place)}
              icon={externalIcon}
              eventHandlers={{ click: () => setSelected(place) }}
            />
          ))}
          {userLocation && <CircleMarker center={userLocation} radius={7} pathOptions={{ color:"#fff", weight:2, fillColor:"#ff982f", fillOpacity:1 }}/>}
        </MapContainer>}
      </div>
      <aside className="panel map-details">
        {selected ? <>
          <div className="eyebrow">{selected.external ? "EXTERNAL SEARCH RESULT" : "WHEELSLOT FACILITY"}</div>
          <h3>{selected.name}</h3>
          <p><MapPin size={15}/>{selected.address}</p>
          {selected.external ? <div className="inline-alert">External location, not managed by WheelSlot. Availability is unknown and parking a vehicle here is not available.</div> :
            <>
              <div className="facility-status">{selected.active ? "ACTIVE FACILITY" : "INACTIVE FACILITY"}</div>
              <div className="lot-availability">
                <span><strong>{selected.totalSpaces}</strong>Total spaces</span>
                <span><strong>{selected.availableSpaces}</strong>Available</span>
                <span><strong>{occupiedSpaces}</strong>Occupied</span>
              </div>
              <div className="map-actions">
                {directionsUrl && <a className="button button-secondary" href={directionsUrl} target="_blank" rel="noreferrer"><Navigation size={16}/>{userLocation ? "Directions in OpenStreetMap" : "Open destination in OpenStreetMap"}</a>}
                {selected.active && <Link className="button button-primary" to={`/spaces?lotId=${encodeURIComponent(selected.id)}`}><CircleParking size={16}/>View parking spaces</Link>}
                <button className="button button-secondary button-small" onClick={refreshSelected}>Refresh availability</button>
              </div>
            </>}
        </> : <div className="empty-state"><MapPin size={24}/><strong>Select a map marker</strong><span>Choose a facility to see backend availability.</span></div>}
        {coordinateLots.length < lots.length && !loadingLots && <div className="coordinate-warning">
          {lots.length - coordinateLots.length} WheelSlot {lots.length - coordinateLots.length === 1 ? "facility has" : "facilities have"} no valid coordinates and cannot be placed on the map.
        </div>}
        {!loadingLots && !lotsError && !lots.length && <div className="empty-state"><CircleParking size={24}/><strong>No facilities registered</strong><span>Add a facility in Parking facilities.</span></div>}
      </aside>
    </div>
    {tileError && <div className="inline-alert">OpenStreetMap tiles could not be loaded. Check your connection or try again later.</div>}
    <p className="map-service-note">Map tiles &copy; OpenStreetMap contributors. External search results use the public Nominatim service and are not WheelSlot facilities.</p>
  </div>;
}
