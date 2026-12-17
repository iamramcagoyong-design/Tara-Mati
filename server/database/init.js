require("dotenv").config();

const Database = require("better-sqlite3");
const { createClient } = require("@libsql/client");
const fs = require("fs");
const path = require("path");

const dbPath = path.resolve(
  process.env.DATABASE_PATH || path.join(__dirname, "..", "..", "data", "tara-mati.db")
);

const schema = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'tourist',
    business_name TEXT,
    business_category TEXT,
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
    latitude REAL,
    longitude REAL,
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
    latitude REAL,
    longitude REAL,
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

  CREATE TABLE IF NOT EXISTS business_documents (
    user_id INTEGER NOT NULL,
    document_type TEXT NOT NULL,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    content BLOB NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, document_type, filename),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`;

function createAdapter(native, mode) {
  const adapter = {
    mode,
    prepare(sql) {
      if (mode === "sqlite") {
        const statement = native.prepare(sql);
        return {
          get: async (...args) => statement.get(...args),
          all: async (...args) => statement.all(...args),
          run: async (...args) => statement.run(...args)
        };
      }

      return {
        get: async (...args) => {
          const result = await native.execute({ sql, args });
          return result.rows[0];
        },
        all: async (...args) => {
          const result = await native.execute({ sql, args });
          return result.rows;
        },
        run: async (...args) => {
          const result = await native.execute({ sql, args });
          return {
            changes: Number(result.rowsAffected),
            lastInsertRowid: Number(result.lastInsertRowid || 0)
          };
        }
      };
    },
    async exec(sql) {
      if (mode === "sqlite") native.exec(sql);
      else await native.executeMultiple(sql);
    },
    async batch(statements) {
      if (mode === "sqlite") {
        const transaction = native.transaction(() => statements.map(({ sql, args = [] }) =>
          native.prepare(sql).run(...args)
        ));
        return transaction();
      }
      return native.batch(statements, "write");
    },
    async close() {
      if (mode === "sqlite") native.close();
      else await native.close();
    }
  };
  return adapter;
}

async function ensureColumn(db, table, column, definition) {
  const columns = await db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some(existing => existing.name === column)) {
    await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

async function initializeDatabase() {
  let native;
  let adapter;
  const hasTursoUrl = Boolean(process.env.TURSO_DATABASE_URL);
  const hasTursoToken = Boolean(process.env.TURSO_AUTH_TOKEN);
  if (hasTursoUrl !== hasTursoToken) {
    throw new Error("Set both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to use Turso.");
  }
  if (process.env.NODE_ENV === "production" && !hasTursoUrl) {
    throw new Error("TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required in production.");
  }

  if (hasTursoUrl) {
    native = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
      intMode: "number"
    });
    adapter = createAdapter(native, "turso");
    await native.execute("PRAGMA foreign_keys = ON");
  } else {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    native = new Database(dbPath);
    native.pragma("foreign_keys = ON");
    adapter = createAdapter(native, "sqlite");
  }

  await adapter.exec(schema);
  await ensureColumn(adapter, "listings", "latitude", "REAL");
  await ensureColumn(adapter, "listings", "longitude", "REAL");
  await ensureColumn(adapter, "submissions", "latitude", "REAL");
  await ensureColumn(adapter, "submissions", "longitude", "REAL");
  await ensureColumn(adapter, "users", "bir_document", "TEXT");
  await ensureColumn(adapter, "users", "government_id_document", "TEXT");
  await ensureColumn(adapter, "users", "business_category", "TEXT");
  await ensureColumn(adapter, "users", "verification_status", "TEXT NOT NULL DEFAULT 'not_required'");

  await adapter.prepare(
    "UPDATE listings SET latitude = ?, longitude = ? WHERE name = ? AND latitude IS NULL AND longitude IS NULL"
  ).run(6.9567992, 126.2075388, "Mati Public Market");
  await adapter.prepare(
    "UPDATE listings SET latitude = ?, longitude = ? WHERE name = ? AND latitude IS NULL AND longitude IS NULL"
  ).run(6.9442424, 126.2483375, "Subangan Museum");

  return adapter;
}

if (require.main === module) {
  initializeDatabase()
    .then(async db => {
      await db.close();
      console.log("Database tables created successfully.");
    })
    .catch(error => {
      console.error("Database initialization failed:", error.message);
      process.exitCode = 1;
    });
}

module.exports = { dbPath, initializeDatabase };
