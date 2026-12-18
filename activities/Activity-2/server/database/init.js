/**
 * Database Initialization Script
 * Creates SQLite tables for users, listings, and submissions
 * Run with: npm run db:init
 */

const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const dbPath = path.join(__dirname, "..", "..", "data", "tara-mati.db");
const dbDir = path.dirname(dbPath);

// Ensure data directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

function initializeDatabase() {
  const db = new Database(dbPath);
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'tourist',
      business_name TEXT,
      business_phone TEXT,
      business_email TEXT,
      bir_document TEXT,
      government_id_document TEXT,
      verification_status TEXT NOT NULL DEFAULT 'not_required',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      description TEXT,
      image TEXT,
      phone TEXT,
      email TEXT,
      rating REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      description TEXT,
      image TEXT,
      phone TEXT,
      email TEXT,
      user_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      topic TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tourist_favorites (
      user_id INTEGER NOT NULL,
      listing_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, listing_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
    );
  `);

  const userColumns = new Set(db.pragma("table_info(users)").map(column => column.name));
  if (!userColumns.has("bir_document")) {
    db.exec("ALTER TABLE users ADD COLUMN bir_document TEXT");
  }
  if (!userColumns.has("government_id_document")) {
    db.exec("ALTER TABLE users ADD COLUMN government_id_document TEXT");
  }
  if (!userColumns.has("verification_status")) {
    db.exec("ALTER TABLE users ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'not_required'");
  }
  return db;
}

if (require.main === module) {
  console.log("Initializing database...");
  initializeDatabase().close();
  console.log("Database tables created successfully.");
}

module.exports = { initializeDatabase, dbPath };