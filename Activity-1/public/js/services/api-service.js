/**
 * API Service - Frontend communication with Express backend
 * Uses fetch() to call REST API endpoints
 */

const API_BASE = "/api";

async function handleResponse(response) {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || `HTTP error ${response.status}`);
  }
  return data;
}

export async function fetchListings() {
  const response = await fetch(`${API_BASE}/listings`);
  return handleResponse(response);
}

export async function fetchListing(id) {
  const response = await fetch(`${API_BASE}/listings/${id}`);
  return handleResponse(response);
}

export async function createListing(listing) {
  const response = await fetch(`${API_BASE}/listings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(listing)
  });
  return handleResponse(response);
}

export async function updateListing(id, listing) {
  const response = await fetch(`${API_BASE}/listings/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(listing)
  });
  return handleResponse(response);
}

export async function deleteListing(id) {
  const response = await fetch(`${API_BASE}/listings/${id}`, {
    method: "DELETE"
  });
  return handleResponse(response);
}

export async function searchListingsAPI(query) {
  const response = await fetch(`${API_BASE}/listings?search=${encodeURIComponent(query)}`);
  return handleResponse(response);
}