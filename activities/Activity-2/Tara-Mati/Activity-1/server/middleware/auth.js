/**
 * Authentication Middleware
 * Session checking and role-based access control
 */

const jwt = require("jsonwebtoken");

// Simplified session check for Activity 5/6
// In full implementation, this would use express-session with bcrypt hashes

// For Activity 5 demo: check for a simple session token
// Activity 6 will use proper express-session + bcrypt

// Middleware: require session
function requireSession(req, res, next) {
  // In Activity 6: check req.session.user
  // For now, allow all requests but mark as unauthenticated
  // The frontend will handle login state
  next();
}

// Middleware: require admin
function requireAdmin(req, res, next) {
  // In Activity 6: check req.session.user.role === "admin"
  // For Activity 5 demo: allow all
  next();
}

// Middleware: require business owner or admin
function requireOwnerOrAdmin(req, res, next) {
  next();
}

module.exports = {
  requireSession,
  requireAdmin,
  requireOwnerOrAdmin
};