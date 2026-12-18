import { getListingById, listingsReady } from "./models/listings-model.js";

const params = new URLSearchParams(window.location.search);
const listingId = Number.parseInt(params.get("listing") || "0", 10);
const favoriteButton = document.getElementById("saveFavoriteButton");
const favoriteSignInPrompt = document.getElementById("favoriteSignInPrompt");
const favoriteStatus = document.getElementById("favoriteStatus");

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

listingsReady.then(() => {
  const listing = getListingById(listingId);
  if (!listing) {
    document.getElementById("listingName").textContent = "Listing not found";
    return;
  }
  document.getElementById("listingName").textContent = listing.name;
  document.getElementById("listingCategory").textContent = listing.category.toUpperCase();
  document.getElementById("listingLocation").textContent = `📍 ${listing.location}`;
  document.getElementById("listingDescription").textContent = listing.description;
  document.getElementById("listingPrice").textContent = listing.price.toLocaleString("en-PH", { style: "currency", currency: "PHP" });
  document.getElementById("listingPhone").textContent = listing.phone || "N/A";
  document.getElementById("listingEmail").textContent = listing.email || "N/A";
  document.getElementById("listingRating").textContent = `⭐ ${listing.rating}`;
  document.getElementById("mapListingName").textContent = listing.name;
  document.title = `${listing.name} - Tara Mati!`;
  initializeFavoriteButton();
});
