const assert = require("node:assert/strict");
const test = require("node:test");
const Database = require("better-sqlite3");
const {
  createInitialAdmin,
  isAdminSetupSecretValid,
  validateAdminCredentials
} = require("./admin-setup");

test("admin setup requires a long exact secret", () => {
  const secret = "a".repeat(64);

  assert.equal(isAdminSetupSecretValid(secret, secret), true);
  assert.equal(isAdminSetupSecretValid(`${secret}x`, secret), false);
  assert.equal(isAdminSetupSecretValid(secret, "short"), false);
  assert.equal(isAdminSetupSecretValid(secret, "a".repeat(4097)), false);
  assert.equal(isAdminSetupSecretValid({}, secret), false);
});

test("admin setup validates credentials before hashing", () => {
  assert.equal(validateAdminCredentials({
    fullName: "Site Admin",
    email: "admin@example.com",
    password: "a-strong-password"
  }), null);
  assert.match(validateAdminCredentials({
    fullName: "Site Admin",
    email: "admin@example.com",
    password: "short"
  }), /12 and 128/);
});

test("only the first administrator can be created", async () => {
  const db = new Database(":memory:");
  db.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL
    )
  `);
  const credentials = {
    fullName: "Site Admin",
    email: "admin@example.com",
    password: "a-strong-password"
  };

  try {
    const userId = await createInitialAdmin(db, credentials);
    const created = db.prepare("SELECT email, full_name, role, password_hash FROM users WHERE id = ?").get(userId);
    assert.equal(created.email, credentials.email);
    assert.equal(created.full_name, credentials.fullName);
    assert.equal(created.role, "admin");
    assert.match(created.password_hash, /^scrypt\$/);
    assert.equal(await createInitialAdmin(db, {
      ...credentials,
      email: "another-admin@example.com"
    }), null);
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'").get().count, 1);
  } finally {
    db.close();
  }
});
