/**
 * Listings Controller - Event handling, search, filters, and form updates
 * Connects the model (data) and view (DOM)
 */

import { getAllListings, getListingsByCategory, listingsReady, searchListings } from "../models/listings-model.js";
import { renderListings } from "../views/listings-view.js";
import { sortListings } from "../services/search-service.js";

// DOM Elements
const listingsGrid = document.getElementById("listingsGrid");
const filterButtons = document.querySelectorAll(".filter-btn");
const categoryCards = document.querySelectorAll(".category-card");
const searchInput = document.getElementById("searchInput");
const requestedSearch = new URLSearchParams(window.location.search).get("search") || "";

if (searchInput && requestedSearch) {
  searchInput.value = requestedSearch;
}

const requestedCategory = new URLSearchParams(window.location.search).get("category")
  || window.location.hash.slice(1);
const hasRequestedCategory = Array.from(filterButtons)
  .some(button => button.dataset.filter === requestedCategory);

// Current filter/sort state
let currentCategory = hasRequestedCategory ? requestedCategory : "all";
let currentSort = "name"; // default sort

/**
 * Render listings to the grid
 */
function render() {
  if (!listingsGrid) return;

  // Get current filtered listings
  const query = searchInput ? searchInput.value.trim() : "";
  let filtered = query
    ? searchListings(query)
    : currentCategory !== "all" ? getListingsByCategory(currentCategory) : getAllListings();

  if (query && currentCategory !== "all") {
    filtered = filtered.filter(listing => listing.category === currentCategory);
  }

  // Apply sorting
  if (currentSort) {
    filtered = sortListings(filtered, currentSort);
  }

  // Render using view
  renderListings(filtered, listingsGrid);
}

/**
 * Handle category filter button click
 */
function handleFilterChange(e) {
  const btn = e.target.closest(".filter-btn");
  if (!btn) return;

  // Update active state
  filterButtons.forEach(b => b.classList.remove("active"));
  btn.classList.add("active");

  currentCategory = btn.dataset.filter;
  render();
}

/**
 * Initialize event listeners
 */
async function init() {
  await listingsReady;

  // Category filter buttons
  filterButtons.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.filter === currentCategory);
    btn.addEventListener("click", handleFilterChange);
  });

  // Category cards hover effects (already styled in CSS)
  categoryCards.forEach(card => {
    card.addEventListener("mouseenter", () => {
      card.style.transform = "translateY(-5px)";
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "translateY(0)";
    });
  });

  // Initial render
  render();
}

// Auto-initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

// Export for use in other modules
export { render, currentCategory, currentSort };