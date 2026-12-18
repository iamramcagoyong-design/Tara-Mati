/**
 * Listings Routes
 * REST API endpoints for listing management
 */

const express = require("express");
const router = express.Router();

// In-memory store (Activity 5 development store)
// Activity 6 will replace with SQLite queries
let listings = [];

// This file will be imported by app.js which has the actual routes
// Routes are defined in app.js for Activity 5 simplicity

module.exports = router;