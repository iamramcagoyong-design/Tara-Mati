const crypto = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);

function isAdminSetupSecretValid(providedSecret, configuredSecret) {
  if (typeof configuredSecret !== "string") {
    return false;
  }
  const configuredLength = Buffer.byteLength(configuredSecret, "utf8");
  if (configuredLength < 32 || configuredLength > 4096) {
    return false;
  }
  if (typeof providedSecret !== "string" || Buffer.byteLength(providedSecret, "utf8") > 4096) {
    return false;
  }

  const expected = crypto.createHash("sha256").update(configuredSecret).digest();
  const actual = crypto.createHash("sha256").update(providedSecret).digest();
  return crypto.timingSafeEqual(actual, expected);
}

function validateAdminCredentials(credentials) {
  if (!credentials || typeof credentials !== "object" || Array.isArray(credentials)) {
    return "Admin credentials are required.";
  }
  const { fullName, email, password } = credentials;
  if (typeof fullName !== "string" || fullName.trim().length < 2 || fullName.trim().length > 120) {
    return "Name must be between 2 and 120 characters.";
  }
  if (typeof email !== "string" || email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return "Enter a valid email address.";
  }
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    return "Password must be between 12 and 128 characters.";
  }
  return null;
}

async function createInitialAdmin(db, credentials) {
  const validationError = validateAdminCredentials(credentials);
  if (validationError) {
    throw new Error(validationError);
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = await scrypt(credentials.password, salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024
  });
  const passwordHash = `scrypt$${salt}$${derivedKey.toString("hex")}`;

  return db.transaction(() => {
    if (db.prepare("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1").get()) {
      return null;
    }

    const result = db.prepare(`
      INSERT INTO users (email, password_hash, full_name, role)
      VALUES (?, ?, ?, 'admin')
    `).run(credentials.email.trim().toLowerCase(), passwordHash, credentials.fullName.trim());
    return Number(result.lastInsertRowid);
  })();
}

module.exports = {
  createInitialAdmin,
  isAdminSetupSecretValid,
  validateAdminCredentials
};
