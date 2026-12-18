# PROJECT_STATUS.md

## Current UI Status
- Shared role-aware hamburger navigation is being implemented across public Tara Mati pages.
- The original tourism-inspired SVG logo assets are being added.
- Login and registration pages are being improved to match the established blue, yellow, and white design system.

## Authentication Status
- SQLite-backed registration and login are active.
- Public roles are Tourist and Business Owner.
- Administrator accounts are created through the secure administrator setup process.
- Business-owner verification remains required according to the existing implementation.

## Implementation Complete
- Tourism-inspired SVG wordmark and mark added.
- Login and registration cards use compact, centered layouts.
- Registration offers only Tourist and Business Owner roles.
- Public pages use one shared role-aware hamburger navigation component.
- Existing session authentication and backend authorization remain in place.

## Remaining Verification
- Perform browser-level interaction checks for menu open/close, floating labels, and role switching.

## Verification
- Final browser and API verification will be recorded after implementation.

## Listing Details Actions
- Get Directions, Call Business, Save to My Places, and Back to Listings use a shared exclusive selected state.
- Buttons start with the normal outlined appearance and show blue only after selection.
- Existing directions, telephone, favorite, and listings navigation behavior remains connected.

## Interactive Mapping Status
- Leaflet 1.9.4 and OpenStreetMap integration is implemented for listing details and all-listings map view.
- The listings table safely supports numeric latitude and longitude fields via migration.
- Existing records remain unchanged and currently display coordinate fallbacks until verified coordinates are entered.
- Administrator and Business Owner listing forms include optional coordinate fields.
- Route verification confirmed public pages return HTTP 200 and all listing API records expose latitude/longitude fields.

## Listing Map Blank-State Fix — Verified
- Diagnosed root cause: every listing initially had null coordinates, so no marker or Leaflet view could be initialized safely.
- Leaflet CSS and JavaScript are served locally at `/vendor/leaflet`.
- Listing Details uses `https://tile.openstreetmap.org/{z}/{x}/{y}.png` with attribution.
- Public Market and Subangan Museum now contain verified OSM-derived coordinates.
- Other listings remain coordinate-less and show the required unavailable-location fallback.
- Public Market, Subangan Museum, coordinate-less Dahican, and Listings routes returned HTTP 200.
- Leaflet JavaScript returned HTTP 200 and a test OpenStreetMap tile returned HTTP 200.
