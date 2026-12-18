/**
 * Search Service - Pure functions for search, filter, and sort logic
 * Used by controllers to process listings data
 */

import { searchListings, getListingsByCategory, getAllListings } from "../models/listings-model.js";

/**
 * Filter listings by category
 * @param {string} category - Category id or "all"
 * @returns {Array} filtered listings
 */
export function filterByCategory(category) {
  return getListingsByCategory(category);
}

/**
 * Search listings by query string
 * @param {string} query - Search query
 * @returns {Array} matching listings
 */
export function performSearch(query) {
  if (!query || query.trim() === "") return getAllListings();
  return searchListings(query);
}

/**
 * Sort listings by a given key
 * @param {Array} listings - Listings to sort
 * @param {string} key - "name", "price-asc", "price-desc", "rating"
 * @returns {Array} sorted listings (new array)
 */
export function sortListings(listings, key) {
  const result = [...listings];
  switch (key) {
    case "name":
      return result.sort((a, b) => a.name.localeCompare(b.name));
    case "price-asc":
      return result.sort((a, b) => a.price - b.price);
    case "price-desc":
      return result.sort((a, b) => b.price - a.price);
    case "rating":
      return result.sort((a, b) => b.rating - a.rating);
    default:
      return result;
  }
}

/**
 * Debounce helper for search input
 */
export function debounce(func, wait) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}
