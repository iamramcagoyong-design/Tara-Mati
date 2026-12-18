import { getListingById, listingsReady } from "./models/listings-model.js";
import { formatListingPrice, getListingCategoryLabel } from "./views/listings-view.js";

const params = new URLSearchParams(window.location.search);
const listingId = Number.parseInt(params.get("listing") || "0", 10);
const favoriteButton = document.getElementById("saveFavoriteButton");
const favoriteSignInPrompt = document.getElementById("favoriteSignInPrompt");
const favoriteStatus = document.getElementById("favoriteStatus");
const directionsButton = document.getElementById("directionsButton");
const callButton = document.getElementById("callButton");
const backButton = document.getElementById("backButton");
const listingActions = [directionsButton, callButton, favoriteButton, backButton].filter(Boolean);
let listingLeafletMap = null;

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.message || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return result.data;
}

function setFavoriteState(isSaved) {
  favoriteButton.dataset.saved = String(isSaved);
  favoriteButton.setAttribute("aria-pressed", String(isSaved));
  favoriteButton.textContent = isSaved ? "Remove from my places" : "Save to my places";
  favoriteButton.hidden = false;
}

async function initializeFavoriteButton() {
  try {
    const user = await api("/api/auth/me");
    if (user.role !== "tourist") return;
    const favorites = await api("/api/tourist/favorites");
    setFavoriteState(favorites.listingIds.includes(listingId));
  } catch (error) {
    if (error.status === 401) {
      favoriteSignInPrompt.hidden = false;
      return;
    }
    favoriteStatus.textContent = error.message;
    favoriteStatus.classList.add("is-error");
  }
}

favoriteButton.addEventListener("click", async () => {
  const isSaved = favoriteButton.dataset.saved === "true";
  favoriteButton.disabled = true;
  favoriteStatus.textContent = "";
  favoriteStatus.classList.remove("is-error");
  try {
    await api(`/api/tourist/favorites/${listingId}`, {
      method: isSaved ? "DELETE" : "POST"
    });
    setFavoriteState(!isSaved);
    favoriteStatus.textContent = isSaved ? "Place removed from your saved list." : "Place saved to your tourist dashboard.";
  } catch (error) {
    favoriteStatus.textContent = error.message;
    favoriteStatus.classList.add("is-error");
  } finally {
    favoriteButton.disabled = false;
  }
});

function setSelectedAction(selectedButton) {
  listingActions.forEach(button => {
    button.classList.toggle("is-selected", button === selectedButton);
    if (button.tagName === "BUTTON") {
      button.setAttribute("aria-pressed", button === selectedButton ? "true" : "false");
    }
  });
}

listingActions.forEach(button => {
  button.addEventListener("click", () => setSelectedAction(button));
});

function escapeMapText(value) {
  const element = document.createElement("div");
  element.textContent = String(value ?? "");
  return element.innerHTML;
}

function setMetaField(id, value) {
  const field = document.getElementById(id);
  const row = field.closest(".meta-item");
  field.textContent = value || "";
  row.hidden = !value;
}

function initializeListingMap(listing) {
  const mapElement = document.getElementById("listingMap");
  const fallback = document.getElementById("listingMapFallback");
  const latitude = Number(listing.latitude);
  const longitude = Number(listing.longitude);
  const hasCoordinates = listing.latitude !== null && listing.latitude !== undefined && listing.latitude !== ""
    && listing.longitude !== null && listing.longitude !== undefined && listing.longitude !== "";
  const hasValidCoordinates = hasCoordinates && Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= -90 && latitude <= 90
    && longitude >= -180 && longitude <= 180;

  if (!mapElement || !hasValidCoordinates) {
    if (listingLeafletMap) {
      listingLeafletMap.off();
      listingLeafletMap.remove();
      listingLeafletMap = null;
    }
    if (mapElement) mapElement.hidden = true;
    if (fallback) {
      fallback.textContent = "Map location is currently unavailable. Verified coordinates are needed for this listing.";
      fallback.hidden = false;
    }
    return;
  }

  if (typeof L === "undefined") {
    if (fallback) {
      fallback.textContent = "The interactive map could not load. Please check your connection and try again.";
      fallback.hidden = false;
    }
    if (mapElement) mapElement.hidden = true;
    return;
  }

  if (listingLeafletMap) {
    listingLeafletMap.off();
    listingLeafletMap.remove();
  }

  if (fallback) fallback.hidden = true;
  mapElement.hidden = false;

  listingLeafletMap = L.map(mapElement, { zoomControl: true, attributionControl: true })
    .setView([latitude, longitude], 15);

  const tileLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  });
  tileLayer.on("tileerror", () => {
    if (fallback) {
      fallback.textContent = "The map tiles could not load. Please check your internet connection.";
      fallback.hidden = false;
    }
  });
  tileLayer.addTo(listingLeafletMap);

  L.marker([latitude, longitude]).addTo(listingLeafletMap)
    .bindPopup(`<strong>${escapeMapText(listing.name)}</strong><br>${escapeMapText(listing.location || "Mati City")}`)
    .openPopup();

  window.requestAnimationFrame(() => listingLeafletMap?.invalidateSize());
  window.setTimeout(() => listingLeafletMap?.invalidateSize(), 250);
}

listingsReady.then(() => {
  const listing = getListingById(listingId);
  if (!listing) {
    document.getElementById("listingName").textContent = "Listing not found";
    return;
  }

  document.getElementById("listingName").textContent = listing.name;
  document.getElementById("listingCategory").textContent = getListingCategoryLabel(listing);
  document.getElementById("listingLocation").textContent = `📍 ${listing.location}`;
  document.getElementById("listingDescription").textContent = listing.description;
  setMetaField("listingPrice", formatListingPrice(listing));
  setMetaField("listingPhone", listing.phone);
  setMetaField("listingEmail", listing.email);
  const rating = Number(listing.rating);
  setMetaField("listingRating", Number.isFinite(rating) && rating > 0 ? `⭐ ${rating}` : "");
  initializeListingMap(listing);

  directionsButton?.addEventListener("click", () => {
    const hasVerifiedCoordinates = listing.latitude !== null && listing.latitude !== undefined && listing.latitude !== ""
      && listing.longitude !== null && listing.longitude !== undefined && listing.longitude !== ""
      && Number.isFinite(Number(listing.latitude)) && Number.isFinite(Number(listing.longitude));
    const destination = hasVerifiedCoordinates
      ? `${Number(listing.latitude)},${Number(listing.longitude)}`
      : encodeURIComponent(`${listing.name}, ${listing.location}, Mati City, Davao Oriental, Philippines`);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${destination}`, "_blank", "noopener,noreferrer");
  });

  const callNumber = listing.phone ? listing.phone.split(/[;,]/)[0].trim() : "";
  if (callNumber) {
    callButton?.addEventListener("click", () => {
      window.location.href = `tel:${callNumber.replace(/[^+0-9]/g, "")}`;
    });
  } else if (callButton) {
    callButton.disabled = true;
    callButton.textContent = "Phone unavailable";
  }

  document.title = `${listing.name} - Tara Mati!`;
  initializeFavoriteButton();
});
