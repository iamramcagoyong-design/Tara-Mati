const mapElement = document.getElementById("allListingsMap");
const fallback = document.getElementById("allListingsMapFallback");
const toggleButtons = document.querySelectorAll(".view-toggle-button");
const listingsSection = document.querySelector(".listings-section");
let map;
let markers;
let listings = [];

const categoryColors = {
  restaurant: "#e4572e",
  accommodation: "#2563eb",
  "tourist-spot": "#159947",
  shopping: "#8b5cf6",
  nightlife: "#9333ea",
  service: "#64748b"
};

function categoryIcon(category) {
  const color = categoryColors[category] || "#1e40af";
  return L.divIcon({
    className: "listing-map-marker",
    html: `<span style="background:${color}"></span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -26]
  });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

async function loadListings() {
  const response = await fetch("/api/listings", { credentials: "same-origin" });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.message || "Unable to load listings.");
  listings = result.data;
}

function activeCategory() {
  const active = document.querySelector(".filter-btn.active");
  return active?.dataset.filter || "all";
}

function renderMarkers() {
  if (!map || typeof L === "undefined") return;
  if (markers) map.removeLayer(markers);
  markers = L.featureGroup();

  const category = activeCategory();
  const search = document.getElementById("searchInput")?.value.trim().toLowerCase() || "";
  const visibleListings = listings.filter(listing => {
    const categoryMatches = category === "all" || listing.category === category;
    const searchMatches = !search || `${listing.name} ${listing.location} ${listing.category_label || listing.category}`.toLowerCase().includes(search);
    const latitude = Number(listing.latitude);
    const longitude = Number(listing.longitude);
    return categoryMatches && searchMatches && Number.isFinite(latitude) && Number.isFinite(longitude);
  });

  visibleListings.forEach(listing => {
    const latitude = Number(listing.latitude);
    const longitude = Number(listing.longitude);
    L.marker([latitude, longitude], { icon: categoryIcon(listing.category) })
      .bindPopup(`<strong>${escapeHtml(listing.name)}</strong><br><span>${escapeHtml(listing.category_label || listing.category.replace("-", " "))}</span><br><a href="listing-details.html?listing=${Number(listing.id)}">View listing details</a>`)
      .addTo(markers);
  });

  markers.addTo(map);
  if (visibleListings.length) {
    if (fallback) fallback.hidden = true;
    map.fitBounds(markers.getBounds(), { padding: [35, 35], maxZoom: 15 });
  } else {
    if (fallback) fallback.hidden = false;
  }
}

async function initializeMap() {
  if (!mapElement || typeof L === "undefined") {
    if (fallback) {
      fallback.textContent = "The interactive map could not load. Please check your connection and try again.";
      fallback.hidden = false;
    }
    return;
  }

  if (!map) {
    map = L.map(mapElement).setView([6.9553, 126.2176], 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
  }

  try {
    await loadListings();
    renderMarkers();
  } catch (error) {
    if (fallback) {
      fallback.textContent = error.message;
      fallback.hidden = false;
    }
  }
}

function showView(view) {
  toggleButtons.forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  const mapView = view === "map";
  mapElement.hidden = !mapView;
  if (fallback) fallback.hidden = true;
  if (listingsSection) listingsSection.hidden = mapView;

  if (mapView) {
    initializeMap().then(() => window.setTimeout(() => map?.invalidateSize(), 100));
  }
}

toggleButtons.forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));
document.querySelectorAll(".filter-btn").forEach(button => button.addEventListener("change", renderMarkers));
document.querySelectorAll(".filter-btn").forEach(button => button.addEventListener("click", () => {
  window.setTimeout(renderMarkers, 0);
}));
document.getElementById("searchInput")?.addEventListener("input", () => window.setTimeout(renderMarkers, 200));
