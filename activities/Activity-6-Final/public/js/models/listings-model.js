/**
 * Listings Model - Curated data and live listings for the Tara Mati! directory
 */

export const sampleListings = [];

export const categories = [
  { id: "restaurant", name: "Restaurants", icon: "🍽️", count: 0 },
  { id: "accommodation", name: "Accommodations", icon: "🏨", count: 0 },
  { id: "tourist-spot", name: "Tourist Spots", icon: "🏝️", count: 0 },
  { id: "shopping", name: "Shopping", icon: "🛍️", count: 0 },
  { id: "nightlife", name: "Nightlife", icon: "🌙", count: 0 },
  { id: "service", name: "Services", icon: "⚒️", count: 0 }
];

function updateListings(listings) {
  sampleListings.splice(0, sampleListings.length, ...listings.map((listing, index) => ({
    ...listing,
    id: listing.id ?? index + 1,
    approved: true
  })));
  categories.forEach(category => {
    category.count = sampleListings.filter(listing => listing.category === category.id).length;
  });
}

async function loadListings() {
  try {
    const response = await fetch("/api/listings");
    if (!response.ok) throw new Error(`Unable to load listings (${response.status}).`);
    const result = await response.json();
    if (!result.success || !Array.isArray(result.data)) {
      throw new Error("The listings response was not valid.");
    }
    updateListings(result.data);
  } catch (error) {
    console.error("Could not load live listings; using the bundled curated catalog:", error);
    const response = await fetch("/curated-listings.json");
    if (!response.ok) throw new Error(`Unable to load bundled listings (${response.status}).`);
    const listings = await response.json();
    if (!Array.isArray(listings)) throw new Error("The bundled listings data was not valid.");
    updateListings(listings);
  }
}

export const listingsReady = loadListings();

export function getAllListings() {
  return sampleListings.filter(listing => listing.approved);
}

export function getListingById(id) {
  return sampleListings.find(listing => listing.id === id);
}

export function getListingsByCategory(category) {
  if (category === "all") return getAllListings();
  return sampleListings.filter(listing => listing.category === category && listing.approved);
}

export function searchListings(query) {
  const lowerQuery = query.toLowerCase();
  return getAllListings().filter(listing =>
    listing.name.toLowerCase().includes(lowerQuery) ||
    listing.description.toLowerCase().includes(lowerQuery) ||
    listing.location.toLowerCase().includes(lowerQuery) ||
    (listing.category_label || "").toLowerCase().includes(lowerQuery) ||
    listing.category.toLowerCase().includes(lowerQuery)
  );
}
