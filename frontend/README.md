# WheelSlot frontend

## Run locally

Create `frontend/.env` with the backend URL if it differs from the default:

```env
VITE_API_BASE_URL=http://localhost:8080/parking-system
```

No map API key or billing account is needed. The map uses Leaflet with OpenStreetMap tiles. WheelSlot facility markers and availability come from the Spring Boot API. Browser geolocation requires user permission and a secure context (HTTPS, or localhost).

## Map services and usage policies

- The map displays OpenStreetMap tiles with attribution. Public tile servers are capacity-limited; follow the [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/), do not bulk-download or prefetch tiles, and use a suitable tile provider or self-host tiles for production/high traffic.
- Submitted external-place searches use Nominatim's public search API, only on explicit form submission (not autocomplete), with in-session result caching and at most one uncached request per second. Follow the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/). The public endpoint is best-effort and not intended for heavy or production-scale use. For higher traffic, use a compliant provider or a self-hosted instance.
- Directions open OpenStreetMap's directions page; routing is provided by its configured routing engine and is subject to that service's availability and policy.

External search results are labeled separately from WheelSlot facilities. Their availability is unknown and they cannot be selected for WheelSlot parking.
