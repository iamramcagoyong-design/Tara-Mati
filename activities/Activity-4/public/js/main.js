/**
 * Main entry point - connects search bar and category interactions
 * with the listings controller and model
 */

import { searchListings, listingsReady } from "./models/listings-model.js";
import { renderListings } from "./views/listings-view.js";
import { performSearch } from "./services/search-service.js";
import { filterByCategory } from "./services/search-service.js";
import { sortListings } from "./services/search-service.js";
import { getAllListings } from "./models/listings-model.js";

const searchInput = document.getElementById("searchInput");
const listingsGrid = document.getElementById("listingsGrid");
const filterButtons = document.querySelectorAll(".filter-btn");

// Debounced search function
const debouncedSearch = async () => {
  await listingsReady;
  const query = searchInput ? searchInput.value.trim() : "";
  let results = performSearch(query);
  // Apply category filter if one is active
  const activeFilter = document.querySelector(".filter-btn.active");
  if (activeFilter) {
    const cat = activeFilter.dataset.filter;
    if (cat && cat !== "all") {
      results = results.filter(l => l.category === cat);
    }
  }
  // Apply sorting (default by name)
  results = sortListings(results, "name");
  renderListings(results, listingsGrid);
};

if (searchInput) {
  const searchForm = searchInput.closest("form");
  if (searchForm) {
    searchForm.addEventListener("submit", event => {
      event.preventDefault();
      clearTimeout(window._searchTimeout);
      debouncedSearch();
    });
  }

  searchInput.addEventListener("input", () => {
    // Debounce search
    clearTimeout(window._searchTimeout);
    window._searchTimeout = setTimeout(debouncedSearch, 300);
  });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      clearTimeout(window._searchTimeout);
      debouncedSearch();
    }
  });
}

// Also handle initial category filter buttons for the homepage grid
if (filterButtons.length > 0) {
  filterButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      filterButtons.forEach(button => button.classList.toggle("active", button === btn));
      const cat = btn.dataset.filter;
      let results = cat === "all" ? getAllListings() : filterByCategory(cat);
      const query = searchInput ? searchInput.value.trim() : "";
      if (query) results = searchListings(query).filter(l => cat === "all" || l.category === cat);
      results = sortListings(results, "name");
      renderListings(results, listingsGrid);
    });
  });
}

// Handle category card clicks (e.g., filter listings by category)
const categoryCards = document.querySelectorAll(".category-card");
categoryCards.forEach(card => {
  card.addEventListener("click", () => {
    const cat = card.dataset.category;
    // Navigate to listings page with category query
    window.location.href = `listings.html?category=${cat}`;
  });
});

// Initialize the grid using the category in the URL, when provided.
if (listingsGrid) {
  listingsReady.then(() => {
    const requestedCategory = new URLSearchParams(window.location.search).get("category")
      || window.location.hash.slice(1);
    const activeCategoryButton = Array.from(filterButtons)
      .find(button => button.dataset.filter === requestedCategory);

    if (activeCategoryButton) {
      filterButtons.forEach(button => button.classList.toggle("active", button === activeCategoryButton));
    }

    const category = activeCategoryButton ? activeCategoryButton.dataset.filter : "all";
    const listings = category === "all" ? getAllListings() : filterByCategory(category);
    renderListings(listings, listingsGrid);
  });
}