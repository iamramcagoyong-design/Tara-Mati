require("dotenv").config();

const crypto = require("crypto");
const fs = require("fs");
const { promisify } = require("util");
const express = require("express");
const path = require("path");
const cors = require("cors");
const { initializeDatabase } = require("./database/init");
const { applyCuratedListings } = require("./database/curated-listings");
const {
  createInitialAdmin,
  isAdminSetupSecretValid,
  validateAdminCredentials
} = require("./database/admin-setup");
const {
  clearSessionCookie,
  requireAdmin,
  requireBusinessOwner,
  requireOwnerOrAdmin,
  requireSession,
  requireTourist,
  requireVerifiedBusinessOwner,
  setSessionCookie
} = require("./middleware/auth");
const {
  getUploadedDocuments,
  handleVerificationUpload,
  removeStoredDocuments,
  removeUploadedDocuments,
  resolveDocumentPath,
  validateBusinessDocuments,
  validateRegistrationDocuments
} = require("./middleware/business-documents");

const app = express();
const PORT = process.env.PORT || 3000;
const db = initializeDatabase();
applyCuratedListings(db);
const scrypt = promisify(crypto.scrypt);
const categories = ["restaurant", "accommodation", "tourist-spot", "shopping", "nightlife", "service"];
const statuses = ["pending", "approved", "rejected"];
const contactTopics = ["website_issue", "listing_issue", "account_help", "feedback", "other"];

app.locals.db = db;
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "..", "public")));
app.use("/images", express.static(path.join(__dirname, "..", "public", "images")));
app.use("/vendor/leaflet", express.static(path.join(__dirname, "..", "node_modules", "leaflet", "dist")));

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    businessName: user.business_name,
    businessCategory: user.business_category || null,
    verificationStatus: user.verification_status
  };
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

async function verifyPassword(password, storedHash) {
  const [algorithm, salt, expectedHex] = storedHash.split("$");
  if (algorithm !== "scrypt" || !salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = await scrypt(password, salt, expected.length, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function validateListing(data) {
  const errors = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return ["A listing object is required."];
  }
  if (typeof data.name !== "string" || !data.name.trim()) errors.push("Name is required.");
  if (!categories.includes(data.category)) errors.push("A valid category is required.");
  if (data.category_label !== undefined && (typeof data.category_label !== "string" || data.category_label.length > 120)) {
    errors.push("Category details must be text no longer than 120 characters.");
  }
  if (typeof data.location !== "string" || !data.location.trim()) errors.push("Location is required.");
  if (data.price_label !== undefined && (typeof data.price_label !== "string" || data.price_label.length > 240)) {
    errors.push("Price details must be text no longer than 240 characters.");
  }
  if (data.price === undefined || !Number.isFinite(Number(data.price)) || Number(data.price) < 0) {
    errors.push("Price must be a valid non-negative number.");
  }
  if (data.status !== undefined && !statuses.includes(data.status)) errors.push("A valid status is required.");

  const hasLatitude = data.latitude !== undefined && data.latitude !== null && data.latitude !== "";
  const hasLongitude = data.longitude !== undefined && data.longitude !== null && data.longitude !== "";
  if (hasLatitude !== hasLongitude) errors.push("Latitude and longitude must be provided together.");
  if (hasLatitude) {
    const latitude = Number(data.latitude);
    const longitude = Number(data.longitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) errors.push("Latitude must be between -90 and 90.");
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) errors.push("Longitude must be between -180 and 180.");
  }
  return errors;
}

function listingValues(data) {
  return [
    data.name.trim(),
    data.category,
    typeof data.category_label === "string" ? data.category_label.trim() : "",
    data.location.trim(),
    Number(data.price),
    typeof data.price_label === "string" ? data.price_label.trim() : "",
    typeof data.description === "string" ? data.description.trim() : "",
    typeof data.image === "string" ? data.image.trim() : "",
    typeof data.phone === "string" ? data.phone.trim() : "",
    typeof data.email === "string" ? data.email.trim() : "",
    data.latitude === undefined || data.latitude === null || data.latitude === "" ? null : Number(data.latitude),
    data.longitude === undefined || data.longitude === null || data.longitude === "" ? null : Number(data.longitude)
  ];
}

async function rejectRegistration(req, res, next, message) {
  try {
    await removeUploadedDocuments(req);
    res.status(400).json({ success: false, message });
  } catch (error) {
    next(error);
  }
}

app.post(
  "/api/auth/register",
  handleVerificationUpload,
  validateRegistrationDocuments,
  async (req, res, next) => {
  const { fullName, email, password, businessName = "", businessCategory = "", role = "tourist" } = req.body || {};
  const documents = getUploadedDocuments(req);
  if (typeof fullName !== "string" || fullName.trim().length < 2) {
    return rejectRegistration(req, res, next, "Name must be at least 2 characters.");
  }
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return rejectRegistration(req, res, next, "Enter a valid email address.");
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    return rejectRegistration(req, res, next, "Password must be between 8 and 128 characters.");
  }
  if (typeof businessName !== "string") {
    return rejectRegistration(req, res, next, "Business name must be text.");
  }
  if (!["tourist", "business_owner"].includes(role)) {
    return rejectRegistration(req, res, next, "Role must be tourist or business_owner.");
  }
  if (role === "business_owner") {
    if (typeof businessName !== "string" || !businessName.trim()) {
      return rejectRegistration(req, res, next, "Business name is required.");
    }
    if (!categories.includes(businessCategory)) {
      return rejectRegistration(req, res, next, "Select a valid business category.");
    }
  }

  try {
    const passwordHash = await hashPassword(password);
    const result = db.prepare(`
      INSERT INTO users (
        email, password_hash, full_name, role, business_name, business_category,
        bir_document, government_id_document, verification_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      email.trim().toLowerCase(),
      passwordHash,
      fullName.trim(),
      role,
      role === "business_owner" ? businessName.trim() || null : null,
      role === "business_owner" ? businessCategory : null,
      documents.birDocument ? documents.birDocument.filename : null,
      documents.governmentId ? documents.governmentId.filename : null,
      role === "business_owner" ? "pending" : "not_required"
    );
    const user = db.prepare(
      "SELECT id, email, full_name, role, business_name, business_category, verification_status FROM users WHERE id = ?"
    ).get(result.lastInsertRowid);
    setSessionCookie(res, user.id);
    res.status(201).json({ success: true, data: publicUser(user) });
  } catch (error) {
    try {
      await removeUploadedDocuments(req);
    } catch (cleanupError) {
      return next(cleanupError);
    }
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ success: false, message: "An account with that email already exists." });
    }
    next(error);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ success: false, message: "Email and password are required." });
  }
  try {
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email.trim().toLowerCase());
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({ success: false, message: "Email or password is incorrect." });
    }
    setSessionCookie(res, user.id);
    res.json({ success: true, data: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/setup", async (req, res, next) => {
  const configuredSecret = process.env.ADMIN_SETUP_SECRET;
  const configuredSecretLength = typeof configuredSecret === "string"
    ? Buffer.byteLength(configuredSecret, "utf8")
    : 0;
  if (configuredSecretLength < 32 || configuredSecretLength > 4096) {
    return res.status(503).json({ success: false, message: "Admin setup is not configured." });
  }
  if (!isAdminSetupSecretValid(req.body && req.body.setupSecret, configuredSecret)) {
    return res.status(403).json({ success: false, message: "Admin setup is not authorized." });
  }

  const credentials = req.body || {};
  const validationError = validateAdminCredentials(credentials);
  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  try {
    const userId = await createInitialAdmin(db, credentials);
    if (!userId) {
      return res.status(409).json({
        success: false,
        message: "Admin setup is closed because an administrator already exists."
      });
    }

    const user = db.prepare(
      "SELECT id, email, full_name, role, business_name, business_category, verification_status FROM users WHERE id = ?"
    ).get(userId);
    setSessionCookie(res, user.id);
    res.status(201).json({ success: true, data: publicUser(user) });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ success: false, message: "An account with that email already exists." });
    }
    next(error);
  }
});

app.get("/api/auth/me", requireSession, (req, res) => {
  res.json({ success: true, data: publicUser(req.user) });
});

app.post("/api/auth/logout", (req, res) => {
  clearSessionCookie(res);
  res.json({ success: true });
});

app.post("/api/contact", (req, res) => {
  const { name, email, topic, message } = req.body || {};
  const errors = [];
  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100) {
    errors.push("Name must be between 2 and 100 characters.");
  }
  if (typeof email !== "string" || email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.push("Enter a valid email address.");
  }
  if (!contactTopics.includes(topic)) errors.push("Select a valid message topic.");
  if (typeof message !== "string" || message.trim().length < 10 || message.trim().length > 5000) {
    errors.push("Message must be between 10 and 5000 characters.");
  }
  if (errors.length) return res.status(400).json({ success: false, errors });

  const result = db.prepare(`
    INSERT INTO contact_messages (name, email, topic, message)
    VALUES (?, ?, ?, ?)
  `).run(name.trim(), email.trim(), topic, message.trim());
  res.status(201).json({ success: true, data: { id: Number(result.lastInsertRowid) } });
});

app.post(
  "/api/auth/business-documents",
  requireBusinessOwner,
  (req, res, next) => {
    if (req.user.verification_status === "verified") {
      return res.status(403).json({ success: false, message: "Your business documents have already been verified." });
    }
    next();
  },
  handleVerificationUpload,
  validateBusinessDocuments,
  async (req, res, next) => {
    const documents = getUploadedDocuments(req);
    const previous = db.prepare(
      "SELECT bir_document, government_id_document FROM users WHERE id = ?"
    ).get(req.user.id);
    let documentsSaved = false;
    try {
      db.prepare(`
        UPDATE users SET bir_document = ?, government_id_document = ?,
          verification_status = 'pending', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(documents.birDocument.filename, documents.governmentId.filename, req.user.id);
      documentsSaved = true;
      await removeStoredDocuments([previous.bir_document, previous.government_id_document]);
      res.json({
        success: true,
        data: { verificationStatus: "pending" }
      });
    } catch (error) {
      if (!documentsSaved) {
        try {
          await removeUploadedDocuments(req);
        } catch (cleanupError) {
          return next(cleanupError);
        }
      }
      next(error);
    }
  }
);

app.get("/api/listings", (req, res) => {
  const listings = db.prepare(
    "SELECT * FROM listings WHERE status = 'approved' ORDER BY id ASC"
  ).all();
  res.json({ success: true, data: listings, count: listings.length });
});

app.get("/api/listings/:id", (req, res) => {
  const listing = db.prepare(
    "SELECT * FROM listings WHERE id = ? AND status = 'approved'"
  ).get(Number(req.params.id));
  if (!listing) return res.status(404).json({ success: false, message: "Listing not found." });
  res.json({ success: true, data: listing });
});

app.post("/api/listings", requireOwnerOrAdmin, (req, res) => {
  const errors = validateListing(req.body);
  if (errors.length) return res.status(400).json({ success: false, errors });
  const values = listingValues(req.body);
  const result = db.prepare(`
    INSERT INTO listings (
      name, category, category_label, location, price, price_label, description, image, phone,
      email, latitude, longitude, status, user_id
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
  `).run(...values, req.user.id);
  const listing = db.prepare("SELECT * FROM listings WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json({ success: true, data: listing });
});

app.get("/api/business/dashboard", requireVerifiedBusinessOwner, (req, res) => {
  const listings = db.prepare(`
    SELECT id, name, category, category_label, location, price, price_label, description, image, phone, email, rating,
      latitude, longitude, status, created_at, updated_at
    FROM listings WHERE user_id = ? ORDER BY created_at DESC
  `).all(req.user.id);
  const counts = {
    total: listings.length,
    pending: listings.filter(listing => listing.status === "pending").length,
    approved: listings.filter(listing => listing.status === "approved").length,
    rejected: listings.filter(listing => listing.status === "rejected").length
  };
  res.json({ success: true, data: { counts, listings } });
});

app.put("/api/business/listings/:id", requireVerifiedBusinessOwner, (req, res) => {
  const errors = validateListing(req.body);
  if (errors.length) return res.status(400).json({ success: false, errors });
  const result = db.prepare(`
    UPDATE listings SET name = ?, category = ?, category_label = ?, location = ?, price = ?, price_label = ?, description = ?,
      image = ?, phone = ?, email = ?, latitude = ?, longitude = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND user_id = ?
  `).run(...listingValues(req.body), Number(req.params.id), req.user.id);
  if (!result.changes) return res.status(404).json({ success: false, message: "Your listing was not found." });
  res.json({
    success: true,
    data: db.prepare("SELECT * FROM listings WHERE id = ? AND user_id = ?")
      .get(Number(req.params.id), req.user.id)
  });
});

app.delete("/api/business/listings/:id", requireVerifiedBusinessOwner, (req, res) => {
  const listing = db.prepare("SELECT * FROM listings WHERE id = ? AND user_id = ?")
    .get(Number(req.params.id), req.user.id);
  if (!listing) return res.status(404).json({ success: false, message: "Your listing was not found." });
  db.prepare("DELETE FROM listings WHERE id = ? AND user_id = ?")
    .run(Number(req.params.id), req.user.id);
  res.json({ success: true, data: listing });
});

app.get("/api/tourist/dashboard", requireTourist, (req, res) => {
  const favorites = db.prepare(`
    SELECT listings.id, listings.name, listings.category, listings.category_label, listings.location, listings.price, listings.price_label,
      listings.description, listings.image, listings.rating, tourist_favorites.created_at AS saved_at
    FROM tourist_favorites
    JOIN listings ON listings.id = tourist_favorites.listing_id
    WHERE tourist_favorites.user_id = ? AND listings.status = 'approved'
    ORDER BY tourist_favorites.created_at DESC
  `).all(req.user.id);
  const approvedListings = db.prepare(
    "SELECT COUNT(*) AS count FROM listings WHERE status = 'approved'"
  ).get().count;
  res.json({
    success: true,
    data: {
      user: publicUser(req.user),
      counts: { favorites: favorites.length, approvedListings },
      favorites
    }
  });
});

app.get("/api/tourist/favorites", requireTourist, (req, res) => {
  const listingIds = db.prepare(`
    SELECT tourist_favorites.listing_id
    FROM tourist_favorites
    JOIN listings ON listings.id = tourist_favorites.listing_id
    WHERE tourist_favorites.user_id = ? AND listings.status = 'approved'
  `).all(req.user.id).map(favorite => favorite.listing_id);
  res.json({ success: true, data: { listingIds } });
});

app.post("/api/tourist/favorites/:listingId", requireTourist, (req, res) => {
  const listingId = Number(req.params.listingId);
  if (!Number.isInteger(listingId) || listingId < 1) {
    return res.status(400).json({ success: false, message: "A valid listing ID is required." });
  }
  const listing = db.prepare(
    "SELECT id FROM listings WHERE id = ? AND status = 'approved'"
  ).get(listingId);
  if (!listing) return res.status(404).json({ success: false, message: "Approved listing not found." });

  db.prepare("INSERT OR IGNORE INTO tourist_favorites (user_id, listing_id) VALUES (?, ?)")
    .run(req.user.id, listingId);
  res.status(201).json({ success: true, data: { listingId } });
});

app.delete("/api/tourist/favorites/:listingId", requireTourist, (req, res) => {
  const listingId = Number(req.params.listingId);
  if (!Number.isInteger(listingId) || listingId < 1) {
    return res.status(400).json({ success: false, message: "A valid listing ID is required." });
  }
  const result = db.prepare(
    "DELETE FROM tourist_favorites WHERE user_id = ? AND listing_id = ?"
  ).run(req.user.id, listingId);
  res.json({ success: true, data: { listingId, removed: Boolean(result.changes) } });
});

app.get("/api/admin/overview", requireAdmin, (req, res) => {
  const counts = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM listings) AS totalListings,
      (SELECT COUNT(*) FROM listings WHERE status = 'approved') AS approvedListings,
      (SELECT COUNT(*) FROM listings WHERE status = 'pending') AS pendingListings,
      (SELECT COUNT(*) FROM users) AS totalUsers
  `).get();
  const listings = db.prepare(`
    SELECT listings.*, users.full_name AS owner_name, users.email AS owner_email
    FROM listings LEFT JOIN users ON users.id = listings.user_id
    ORDER BY CASE listings.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
      listings.created_at DESC
  `).all();
  res.json({ success: true, data: { counts, listings } });
});

app.get("/api/admin/contact-messages", requireAdmin, (req, res) => {
  const messages = db.prepare(`
    SELECT id, name, email, topic, message, is_read, created_at
    FROM contact_messages ORDER BY created_at DESC, id DESC
  `).all();
  const unreadCount = db.prepare(
    "SELECT COUNT(*) AS count FROM contact_messages WHERE is_read = 0"
  ).get().count;
  res.json({ success: true, data: { messages, unreadCount } });
});

app.patch("/api/admin/contact-messages/:id/read", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: "A valid message ID is required." });
  }
  const result = db.prepare(
    "UPDATE contact_messages SET is_read = 1 WHERE id = ?"
  ).run(id);
  if (!result.changes) return res.status(404).json({ success: false, message: "Contact message not found." });
  const contactMessage = db.prepare(`
    SELECT id, name, email, topic, message, is_read, created_at
    FROM contact_messages WHERE id = ?
  `).get(id);
  res.json({ success: true, data: contactMessage });
});

app.get("/api/admin/users", requireAdmin, (req, res) => {
  const users = db.prepare(`
    SELECT id, email, full_name, role, business_name, created_at, verification_status,
      (bir_document IS NOT NULL) AS has_bir_document,
      (government_id_document IS NOT NULL) AS has_government_id
    FROM users ORDER BY created_at DESC
  `).all();
  res.json({ success: true, data: users });
});

app.get("/api/admin/users/:id/documents/:documentType", requireAdmin, async (req, res, next) => {
  const documentColumns = {
    bir: "bir_document",
    id: "government_id_document"
  };
  const column = documentColumns[req.params.documentType];
  if (!column) return res.status(404).json({ success: false, message: "Document not found." });

  const user = db.prepare(
    `SELECT ${column} AS filename FROM users WHERE id = ? AND role = 'business_owner'`
  ).get(Number(req.params.id));
  if (!user || !user.filename) {
    return res.status(404).json({ success: false, message: "Document not found." });
  }

  try {
    const file = resolveDocumentPath(user.filename);
    await fs.promises.access(file);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Content-Security-Policy", "frame-ancestors 'self'");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${req.params.documentType}-verification${path.extname(file)}"`
    );
    res.sendFile(file, error => {
      if (error) {
        if (res.headersSent) return res.destroy(error);
        next(error);
      }
    });
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.status(404).json({ success: false, message: "Document file is unavailable." });
    }
    next(error);
  }
});

app.patch("/api/admin/users/:id/verification", requireAdmin, async (req, res, next) => {
  const { status } = req.body || {};
  if (!["pending", "verified", "rejected"].includes(status)) {
    return res.status(400).json({ success: false, message: "Verification status must be pending, verified, or rejected." });
  }
  const userId = Number(req.params.id);
  const user = db.prepare(`
    SELECT id, role, bir_document, government_id_document
    FROM users WHERE id = ?
  `).get(userId);
  if (!user) return res.status(404).json({ success: false, message: "User not found." });
  if (user.role !== "business_owner") {
    return res.status(400).json({ success: false, message: "Only business-owner accounts require document verification." });
  }
  if (!user.bir_document || !user.government_id_document) {
    return res.status(400).json({ success: false, message: "Both verification documents are required." });
  }
  if (status === "verified") {
    try {
      await Promise.all([
        fs.promises.access(resolveDocumentPath(user.bir_document)),
        fs.promises.access(resolveDocumentPath(user.government_id_document))
      ]);
    } catch (error) {
      if (error.code === "ENOENT") {
        return res.status(400).json({ success: false, message: "Both document files must be available before verification." });
      }
      return next(error);
    }
  }

  db.prepare(
    "UPDATE users SET verification_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
  ).run(status, userId);
  res.json({ success: true, data: { id: userId, verificationStatus: status } });
});

app.post("/api/admin/listings", requireAdmin, (req, res) => {
  const errors = validateListing(req.body);
  if (errors.length) return res.status(400).json({ success: false, errors });
  const values = listingValues(req.body);
  const status = req.body.status || "approved";
  const result = db.prepare(`
    INSERT INTO listings (
      name, category, category_label, location, price, price_label, description, image, phone,
      email, latitude, longitude, status, user_id
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
  `).run(...values, status);
  res.status(201).json({
    success: true,
    data: db.prepare("SELECT * FROM listings WHERE id = ?").get(result.lastInsertRowid)
  });
});

app.put("/api/admin/listings/:id", requireAdmin, (req, res) => {
  const errors = validateListing(req.body);
  if (errors.length) return res.status(400).json({ success: false, errors });
  const result = db.prepare(`
    UPDATE listings SET name = ?, category = ?, category_label = ?, location = ?, price = ?, price_label = ?, description = ?,
      image = ?, phone = ?, email = ?, latitude = ?, longitude = ?, status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(...listingValues(req.body), req.body.status || "pending", Number(req.params.id));
  if (!result.changes) return res.status(404).json({ success: false, message: "Listing not found." });
  res.json({
    success: true,
    data: db.prepare("SELECT * FROM listings WHERE id = ?").get(Number(req.params.id))
  });
});

app.patch("/api/admin/listings/:id/status", requireAdmin, (req, res) => {
  const { status } = req.body || {};
  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ success: false, message: "Status must be approved or rejected." });
  }
  const result = db.prepare(
    "UPDATE listings SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
  ).run(status, Number(req.params.id));
  if (!result.changes) return res.status(404).json({ success: false, message: "Listing not found." });
  res.json({
    success: true,
    data: db.prepare("SELECT * FROM listings WHERE id = ?").get(Number(req.params.id))
  });
});

app.delete("/api/admin/listings/:id", requireAdmin, (req, res) => {
  const listing = db.prepare("SELECT * FROM listings WHERE id = ?").get(Number(req.params.id));
  if (!listing) return res.status(404).json({ success: false, message: "Listing not found." });
  db.prepare("DELETE FROM listings WHERE id = ?").run(Number(req.params.id));
  res.json({ success: true, data: listing });
});

app.patch("/api/admin/users/:id/role", requireAdmin, async (req, res, next) => {
  const { role } = req.body || {};
  const userId = Number(req.params.id);
  if (!["admin", "business_owner", "tourist"].includes(role)) {
    return res.status(400).json({ success: false, message: "Role must be admin, business_owner, or tourist." });
  }
  const user = db.prepare(`
    SELECT id, role, bir_document, government_id_document, verification_status
    FROM users WHERE id = ?
  `).get(userId);
  if (!user) return res.status(404).json({ success: false, message: "User not found." });
  if (userId === req.user.id && role !== "admin") {
    return res.status(400).json({ success: false, message: "You cannot remove your own administrator role." });
  }
  if (user.role === "admin" && role !== "admin") {
    const adminCount = db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'").get().count;
    if (adminCount <= 1) {
      return res.status(400).json({ success: false, message: "The last administrator cannot be demoted." });
    }
  }

  if (role === "business_owner" && user.role !== "business_owner" &&
      (!user.bir_document || !user.government_id_document)) {
    return res.status(400).json({
      success: false,
      message: "Business owners must submit both verification documents during registration."
    });
  }

  const keepDocuments = role === "business_owner";
  const oldDocuments = keepDocuments ? [] : [user.bir_document, user.government_id_document];
  const verificationStatus = keepDocuments
    ? (user.role === "business_owner" ? user.verification_status : "pending")
    : "not_required";
  try {
    db.prepare(`
      UPDATE users SET role = ?, verification_status = ?,
        bir_document = ?, government_id_document = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      role,
      verificationStatus,
      keepDocuments ? user.bir_document : null,
      keepDocuments ? user.government_id_document : null,
      userId
    );
    await removeStoredDocuments(oldDocuments);
  } catch (error) {
    return next(error);
  }
  res.json({
    success: true,
    data: db.prepare(`
      SELECT id, email, full_name, role, business_name, created_at, verification_status
      FROM users WHERE id = ?
    `).get(userId)
  });
});

app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "admin.html"));
});

app.get("/admin-setup", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "admin-setup.html"));
});

app.get("/listings", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "listings.html"));
});

app.get("/tourist-listings", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "tourist-listings.html"));
});

app.get("/business-dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "business-dashboard.html"));
});

app.get("/tourist-dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "tourist-dashboard.html"));
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ success: false, message: "An unexpected server error occurred." });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Tara Mati! server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
