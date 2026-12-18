require("dotenv").config();

const crypto = require("crypto");
const { promisify } = require("util");
const { initializeDatabase } = require("./init");

const scrypt = promisify(crypto.scrypt);

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME;

  if (!email || !password || !fullName) {
    throw new Error("Set ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_NAME before creating an admin.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }
  if (password.length < 8 || password.length > 128) {
    throw new Error("ADMIN_PASSWORD must be between 8 and 128 characters.");
  }
  if (fullName.trim().length < 2) {
    throw new Error("ADMIN_NAME must be at least 2 characters.");
  }

  const db = initializeDatabase();
  try {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
    db.prepare(`
      INSERT INTO users (email, password_hash, full_name, role)
      VALUES (?, ?, ?, 'admin')
    `).run(email.trim().toLowerCase(), `scrypt$${salt}$${hash.toString("hex")}`, fullName.trim());
    console.log(`Administrator account created for ${email.trim().toLowerCase()}.`);
  } finally {
    db.close();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
