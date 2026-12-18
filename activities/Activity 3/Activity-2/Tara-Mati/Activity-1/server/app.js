/**
 * Tara Mati! - Express Server
 * Main entry point for the backend API
 * Run with: npm start
 */

const express = require("express");
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, "..", "public")));

// Serve static images
app.use("/images", express.static(path.join(__dirname, "..", "public", "images")));

// In-memory store for listings (Activity 5 development store)
// Will be replaced by SQLite queries in Activity 6
let listings = [
  {
    id: 1,
    name: "Dahican Beach Resort",
    category: "accommodation",
    location: "Barangay Dahican, Mati City",
    price: 3500,
    description: "Beachfront resort with stunning views of the Pacific Ocean.",
    image: "images/dahican-resort.jpg",
    phone: "+63 912 345 6789",
    email: "info@dahicanresort.com",
    rating: 4.8,
    status: "approved"
  },
  {
    id: 2,
    name: "Subangan Museum",
    category: "tourist-spot",
    location: "Brgy. Poblacion, Mati City",
    price: 50,
    description: "Home to the famous Davor - largest whale shark skeleton in PH.",
    image: "images/subangan-museum.jpg",
    phone: "+63 87 388 1234",
    email: "subangan@mati.gov.ph",
    rating: 4.7,
    status: "approved"
  },
  {
    id: 3,
    name: "Sleeping Dinosaur Island",
    category: "tourist-spot",
    location: "Pujada Bay, Mati City",
    price: 200,
    description: "Iconic island formation resembling a sleeping dinosaur.",
    image: "images/sleeping-dinosaur.jpg",
    phone: "",
    email: "",
    rating: 4.9,
    status: "approved"
  },
  {
    id: 4,
    name: "Kawayan Restaurant",
    category: "restaurant",
    location: "Rizal Street, Mati City",
    price: 250,
    description: "Authentic Filipino cuisine with fresh seafood and local delicacies.",
    image: "images/kawayan-restaurant.jpg",
    phone: "+63 917 888 9999",
    email: "kawayan@email.com",
    rating: 4.5,
    status: "approved"
  },
  {
    id: 5,
    name: "The Coffee Bean Mati",
    category: "restaurant",
    location: "National Highway, Mati City",
    price: 150,
    description: "Cozy cafe serving premium local coffee.",
    image: "images/coffee-bean.jpg",
    phone: "+63 922 111 2222",
    email: "coffeebean@mati.ph",
    rating: 4.6,
    status: "approved"
  },
  {
    id: 6,
    name: "Hotel Mati",
    category: "accommodation",
    location: "Poblacion, Mati City",
    price: 2800,
    description: "Modern hotel in the city center.",
    image: "images/hotel-mati.jpg",
    phone: "+63 87 388 5678",
    email: "reservations@hotelmati.ph",
    rating: 4.2,
    status: "approved"
  },
  {
    id: 7,
    name: "Waniban Island",
    category: "tourist-spot",
    location: "Pujada Bay, Mati City",
    price: 300,
    description: "White sand beach island for island hopping.",
    image: "images/waniban-island.jpg",
    phone: "",
    email: "",
    rating: 4.8,
    status: "approved"
  },
  {
    id: 8,
    name: "Pujada Bay View Resort",
    category: "accommodation",
    location: "Brgy. Lawigan, Mati City",
    price: 4200,
    description: "Luxury resort overlooking Pujada Bay.",
    image: "images/pujada-bay-resort.jpg",
    phone: "+63 87 388 9999",
    email: "bookings@pujadabay.ph",
    rating: 4.9,
    status: "approved"
  }
];

let nextId = listings.length + 1;

// Validation helper
function validateListing(data) {
  const errors = [];
  if (!data.name || data.name.trim() === "") {
    errors.push("Name is required");
  }
  if (!data.category || !["restaurant", "accommodation", "tourist-spot", "shopping", "nightlife", "service"].includes(data.category)) {
    errors.push("Valid category is required");
  }
  if (!data.location || data.location.trim() === "") {
    errors.push("Location is required");
  }
  if (data.price === undefined || isNaN(Number(data.price)) || Number(data.price) < 0) {
    errors.push("Price must be a valid non-negative number");
  }
  return errors;
}

// GET /api/listings - get all approved listings
app.get("/api/listings", (req, res) => {
  try {
    const approved = listings.filter(l => l.status === "approved");
    res.json({ success: true, data: approved, count: approved.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/listings/:id - get single listing
app.get("/api/listings/:id", (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const listing = listings.find(l => l.id === id);
    if (!listing) {
      return res.status(404).json({ success: false, message: "Listing not found" });
    }
    res.json({ success: true, data: listing });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/listings - create listing
app.post("/api/listings", (req, res) => {
  try {
    const errors = validateListing(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, errors });
    }
    const listing = {
      id: nextId++,
      name: req.body.name.trim(),
      category: req.body.category,
      location: req.body.location.trim(),
      price: Number(req.body.price),
      description: req.body.description || "",
      image: req.body.image || "images/default.jpg",
      phone: req.body.phone || "",
      email: req.body.email || "",
      rating: 0,
      status: "pending"
    };
    listings.push(listing);
    res.status(201).json({ success: true, data: listing });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/listings/:id - update listing
app.put("/api/listings/:id", (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const index = listings.findIndex(l => l.id === id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: "Listing not found" });
    }
    const errors = validateListing(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, errors });
    }
    listings[index] = {
      ...listings[index],
      name: req.body.name.trim(),
      category: req.body.category,
      location: req.body.location.trim(),
      price: Number(req.body.price),
      description: req.body.description || "",
      image: req.body.image || listings[index].image,
      phone: req.body.phone || "",
      email: req.body.email || "",
      status: req.body.status || listings[index].status,
      updated_at: new Date().toISOString()
    };
    res.json({ success: true, data: listings[index] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/listings/:id - delete listing
app.delete("/api/listings/:id", (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const index = listings.findIndex(l => l.id === id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: "Listing not found" });
    }
    const deleted = listings.splice(index, 1);
    res.json({ success: true, data: deleted[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Catch-all: serve frontend index.html for non-API routes
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Tara Mati! server running at http://localhost:${PORT}`);
  console.log(`API endpoints: GET/POST /api/listings, GET/PUT/DELETE /api/listings/:id`);
});

module.exports = app;