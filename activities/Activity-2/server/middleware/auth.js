const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const SESSION_COOKIE = "tara_mati_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 12;

function getSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set in production.");
  }

  const secretPath = path.join(__dirname, "..", "..", "data", "private", "session-secret");
  fs.mkdirSync(path.dirname(secretPath), { recursive: true });
  try {
    const secret = fs.readFileSync(secretPath, "utf8").trim();
    if (!secret) throw new Error("The persisted session secret is empty.");
    return secret;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const secret = crypto.randomBytes(32).toString("hex");
  try {
    fs.writeFileSync(secretPath, secret, { encoding: "utf8", flag: "wx", mode: 0o600 });
    return secret;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    const persistedSecret = fs.readFileSync(secretPath, "utf8").trim();
    if (!persistedSecret) throw new Error("The persisted session secret is empty.");
    return persistedSecret;
  }
}

const sessionSecret = getSessionSecret();

function createSessionToken(userId) {
  const payload = Buffer.from(JSON.stringify({
    userId,
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS
  })).toString("base64url");
  const signature = crypto.createHmac("sha256", sessionSecret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function setSessionCookie(res, userId) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${createSessionToken(userId)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DURATION_SECONDS}${secure}`
  );
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

function readSessionUserId(req) {
  const cookieHeader = req.headers.cookie || "";
  const sessionCookie = cookieHeader.split(";").map(value => value.trim())
    .find(value => value.startsWith(`${SESSION_COOKIE}=`));
  if (!sessionCookie) return null;

  const token = sessionCookie.slice(SESSION_COOKIE.length + 1);
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expected = crypto.createHmac("sha256", sessionSecret).update(payload).digest();
  let actual;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!Number.isInteger(data.userId) || data.expiresAt <= Math.floor(Date.now() / 1000)) return null;
    return data.userId;
  } catch {
    return null;
  }
}

function requireSession(req, res, next) {
  const userId = readSessionUserId(req);
  if (!userId) {
    return res.status(401).json({ success: false, message: "Please sign in to continue." });
  }

  const user = req.app.locals.db.prepare(
    "SELECT id, email, full_name, role, business_name, verification_status FROM users WHERE id = ?"
  ).get(userId);
  if (!user) {
    clearSessionCookie(res);
    return res.status(401).json({ success: false, message: "Your session is no longer valid." });
  }

  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  requireSession(req, res, () => {
    if (req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Administrator access is required." });
    }
    next();
  });
}

function requireOwnerOrAdmin(req, res, next) {
  requireSession(req, res, () => {
    if (req.user.role === "business_owner" &&
        !["verified", "not_required"].includes(req.user.verification_status)) {
      return res.status(403).json({
        success: false,
        message: "Your BIR Certificate of Registration and government ID must be verified before submitting listings."
      });
    }
    if (req.user.role !== "business_owner" && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Access is not permitted." });
    }
    next();
  });
}

function requireBusinessOwner(req, res, next) {
  requireSession(req, res, () => {
    if (req.user.role !== "business_owner") {
      return res.status(403).json({ success: false, message: "A business-owner account is required." });
    }
    next();
  });
}

function requireTourist(req, res, next) {
  requireSession(req, res, () => {
    if (req.user.role !== "tourist") {
      return res.status(403).json({ success: false, message: "A tourist account is required." });
    }
    next();
  });
}

function requireVerifiedBusinessOwner(req, res, next) {
  requireBusinessOwner(req, res, () => {
    if (!["verified", "not_required"].includes(req.user.verification_status)) {
      return res.status(403).json({
        success: false,
        message: "Business verification must be approved before using the owner dashboard."
      });
    }
    next();
  });
}

module.exports = {
  clearSessionCookie,
  requireAdmin,
  requireBusinessOwner,
  requireOwnerOrAdmin,
  requireSession,
  requireTourist,
  requireVerifiedBusinessOwner,
  setSessionCookie
};
