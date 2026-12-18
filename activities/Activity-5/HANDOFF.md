# HANDOFF.md

## Implementation Scope
Continue in the existing Tara Mati project. Preserve the current Express, SQLite, session-cookie, and role-based authorization architecture.

## UI Continuity
Use the shared `public/js/navbar.js` component for public pages. Keep the existing dashboard layouts intact.

## Authentication Continuity
Do not expose public administrator registration. Public registration remains limited to tourist and business-owner roles.

## UI Components
- `public/js/navbar.js` owns the public-page hamburger menu and role-aware links.
- `public/images/tara-mati-logo.svg` is the full brand wordmark.
- `public/images/tara-mati-mark.svg` is the compact tourism mark.
- Login and registration styling is scoped under shared auth-page classes in `public/css/style.css`.

## Verification Notes
Do not treat frontend menu visibility as authorization. Protected endpoints continue to enforce user role on the Express backend.

## Listing Details Actions
- `listing-action-button` and `is-selected` are managed in `public/js/listing-details.js`.
- Only one action in the Listing Details sidebar should be selected at a time.
- External directions, telephone, favorite API, and Back navigation behavior remain in the existing handlers.

## Interactive Map Implementation
- Leaflet 1.9.4 loads from the CDN with OpenStreetMap tiles and visible attribution.
- `listing-details.js` renders one listing-specific marker and falls back when coordinates are missing.
- `all-listings-map.js` renders approved API listings in Map View with category-colored markers.
- `server/database/init.js` migrates `latitude` and `longitude` without recreating existing tables.
- Coordinate values are validated server-side; existing records were not assigned invented coordinates.

## Listing Map Blank Fix
- The blank gray map was caused by every existing listing having null coordinates, not by a visual background issue.
- Leaflet 1.9.4 is served locally from `/vendor/leaflet`.
- `listing-details.js` validates coordinate ranges, removes stale map instances, initializes once, adds the official OpenStreetMap tile layer, and invalidates Leaflet size after rendering.
- Mati Public Market and Subangan Museum received OSM Nominatim-derived coordinates. Other listings remain coordinate-less until verified.

## Listing Map Fix — Final
- A gray map was initially caused by missing coordinates, not by hiding or recoloring the container.
- Local Leaflet assets are installed as npm dependencies and served by Express.
- The Listing Details initializer validates -90/90 latitude and -180/180 longitude, removes stale instances, uses official OSM tiles, creates a listing marker, opens its popup, and calls invalidateSize.
- Mati Public Market: 6.9567992, 126.2075388.
- Subangan Museum: 6.9442424, 126.2483375.
- Unknown listing coordinates must remain null and display the unavailable fallback.
