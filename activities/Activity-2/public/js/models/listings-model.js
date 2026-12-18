/**
 * Listings Model - Sample data for Tara Mati! tourism directory
 * Uses JavaScript array with modern ES6+ features
 */

// Sample listings data for Mati City
export const sampleListings = [
  {
    id: 1,
    name: "Dahican Beach Resort",
    category: "accommodation",
    location: "Barangay Dahican, Mati City",
    price: 3500,
    description: "Beachfront resort with stunning views of the Pacific Ocean. Perfect for surfing enthusiasts and beach lovers.",
    image: "images/dahican-resort.jpg",
    phone: "+63 912 345 6789",
    email: "info@dahicanresort.com",
    rating: 4.8,
    features: ["Beachfront", "Surfing", "Restaurant", "Free WiFi"],
    approved: true
  },
  {
    id: 2,
    name: "Subangan Museum",
    category: "tourist-spot",
    location: "Brgy. Poblacion, Mati City",
    price: 50,
    description: "Home to the famous Davor - the largest whale shark skeleton in the Philippines. A must-visit cultural landmark.",
    image: "images/subangan-museum.jpg",
    phone: "+63 87 388 1234",
    email: "subangan@mati.gov.ph",
    rating: 4.7,
    features: ["Cultural Heritage", "Whale Shark Skeleton", "Guided Tours"],
    approved: true
  },
  {
    id: 3,
    name: "Sleeping Dinosaur Island",
    category: "tourist-spot",
    location: "Pujada Bay, Mati City",
    price: 200,
    description: "Iconic island formation resembling a sleeping dinosaur. Best viewed from the Pujada Bay boardwalk at sunset.",
    image: "images/sleeping-dinosaur.jpg",
    phone: "",
    email: "",
    rating: 4.9,
    features: ["Scenic Viewpoint", "Photography", "Sunset Spot"],
    approved: true
  },
  {
    id: 4,
    name: "Kawayan Restaurant",
    category: "restaurant",
    location: "Rizal Street, Mati City",
    price: 250,
    description: "Authentic Filipino cuisine with a focus on fresh seafood and local delicacies. Famous for their kinilaw and grilled tuna.",
    image: "images/kawayan-restaurant.jpg",
    phone: "+63 917 888 9999",
    email: "kawayan@email.com",
    rating: 4.5,
    features: ["Seafood", "Local Cuisine", "Family Dining", "Parking"],
    approved: true
  },
  {
    id: 5,
    name: "Mati Public Market",
    category: "shopping",
    location: "Poblacion, Mati City",
    price: 0,
    description: "Bustling local market offering fresh produce, seafood, local crafts, and pasalubong items.",
    image: "images/mati-market.jpg",
    phone: "",
    email: "",
    rating: 4.3,
    features: ["Fresh Produce", "Local Crafts", "Pasalubong", "Daily Market"],
    approved: true
  },
  {
    id: 6,
    name: "Hotel Mati",
    category: "accommodation",
    location: "Poblacion, Mati City",
    price: 2800,
    description: "Modern hotel in the city center with comfortable rooms, restaurant, and conference facilities.",
    image: "images/hotel-mati.jpg",
    phone: "+63 87 388 5678",
    email: "reservations@hotelmati.ph",
    rating: 4.2,
    features: ["City Center", "Restaurant", "Conference Rooms", "Free WiFi", "Airport Transfer"],
    approved: true
  },
  {
    id: 7,
    name: "Waniban Island",
    category: "tourist-spot",
    location: "Pujada Bay, Mati City",
    price: 300,
    description: "Pristine white sand beach island perfect for island hopping, snorkeling, and relaxation.",
    image: "images/waniban-island.jpg",
    phone: "",
    email: "",
    rating: 4.8,
    features: ["White Sand Beach", "Snorkeling", "Island Hopping", "Clear Waters"],
    approved: true
  },
  {
    id: 8,
    name: "The Coffee Bean Mati",
    category: "restaurant",
    location: "National Highway, Mati City",
    price: 150,
    description: "Cozy cafe serving premium local coffee, pastries, and light meals. Great for working or relaxing.",
    image: "images/coffee-bean.jpg",
    phone: "+63 922 111 2222",
    email: "coffeebean@mati.ph",
    rating: 4.6,
    features: ["Local Coffee", "Pastries", "Cozy Ambience", "Free WiFi", "Outdoor Seating"],
    approved: true
  },
  {
    id: 9,
    name: "Mati Centennial Park",
    category: "tourist-spot",
    location: "Poblacion, Mati City",
    price: 0,
    description: "Historical park commemorating Mati's cityhood. Features monuments, gardens, and walking paths.",
    image: "images/centennial-park.jpg",
    phone: "",
    email: "",
    rating: 4.1,
    features: ["Historical Site", "Gardens", "Walking Paths", "Free Entry"],
    approved: true
  },
  {
    id: 10,
    name: "Bamboo Crafts Store",
    category: "shopping",
    location: "Brgy. Sainz, Mati City",
    price: 100,
    description: "Local artisan shop featuring handcrafted bamboo products, furniture, and home decor.",
    image: "images/bamboo-crafts.jpg",
    phone: "+63 933 444 5555",
    email: "bamboocrafts@mati.ph",
    rating: 4.4,
    features: ["Handcrafted", "Bamboo Furniture", "Home Decor", "Custom Orders"],
    approved: true
  },
  {
    id: 11,
    name: "Pujada Bay View Resort",
    category: "accommodation",
    location: "Brgy. Lawigan, Mati City",
    price: 4200,
    description: "Luxury resort overlooking Pujada Bay with private beach, pool, and world-class amenities.",
    image: "images/pujada-bay-resort.jpg",
    phone: "+63 87 388 9999",
    email: "bookings@pujadabay.ph",
    rating: 4.9,
    features: ["Bay View", "Private Beach", "Swimming Pool", "Spa", "Fine Dining"],
    approved: true
  },
  {
    id: 12,
    name: "Mati City Hall",
    category: "service",
    location: "Poblacion, Mati City",
    price: 0,
    description: "Main government center offering various public services and tourist information.",
    image: "images/mati-city-hall.jpg",
    phone: "+63 87 388 0000",
    email: "info@mati.gov.ph",
    rating: 4.0,
    features: ["Government Services", "Tourist Info", "Permits", "Business Registration"],
    approved: true
  }
];

// Category metadata for display
export const categories = [
  { id: "restaurant", name: "Restaurants", icon: "🍽️", count: 0 },
  { id: "accommodation", name: "Accommodations", icon: "🏨", count: 0 },
  { id: "tourist-spot", name: "Tourist Spots", icon: "🏝️", count: 0 },
  { id: "shopping", name: "Shopping", icon: "🛍️", count: 0 },
  { id: "nightlife", name: "Nightlife", icon: "🌙", count: 0 },
  { id: "service", name: "Services", icon: "⚒️", count: 0 }
];

// Calculate category counts
categories.forEach(cat => {
  cat.count = sampleListings.filter(l => l.category === cat.id && l.approved).length;
});

export const listingsReady = fetch("/api/listings")
  .then(response => {
    if (!response.ok) throw new Error(`Unable to load listings (${response.status}).`);
    return response.json();
  })
  .then(result => {
    if (!result.success || !Array.isArray(result.data)) {
      throw new Error("The listings response was not valid.");
    }
    sampleListings.splice(0, sampleListings.length, ...result.data.map(listing => ({
      ...listing,
      approved: true
    })));
    categories.forEach(category => {
      category.count = sampleListings.filter(listing => listing.category === category.id).length;
    });
  })
  .catch(error => {
    console.error("Could not load live listings:", error);
  });

// Export utility functions
export function getAllListings() {
  return sampleListings.filter(l => l.approved);
}

export function getListingById(id) {
  return sampleListings.find(l => l.id === id);
}

export function getListingsByCategory(category) {
  if (category === "all") return getAllListings();
  return sampleListings.filter(l => l.category === category && l.approved);
}

export function searchListings(query) {
  const lowerQuery = query.toLowerCase();
  return getAllListings().filter(listing =>
    listing.name.toLowerCase().includes(lowerQuery) ||
    listing.description.toLowerCase().includes(lowerQuery) ||
    listing.location.toLowerCase().includes(lowerQuery) ||
    listing.category.toLowerCase().includes(lowerQuery)
  );
}