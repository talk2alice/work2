const jwt = require("jsonwebtoken");

function jwtSecret() {
  return process.env.JWT_SECRET || "dev-jwt-secret-change-in-production";
}

/**
 * Reads user id from Authorization: Bearer <JWT>
 */
function getUserIdFromJwt(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) return null;
  try {
    const token = auth.slice(7);
    const payload = jwt.verify(token, jwtSecret());
    const id = payload.sub ?? payload.userId;
    return id != null ? Number(id) : null;
  } catch {
    return null;
  }
}

/**
 * Session-based auth (express-session stores session id in a signed cookie).
 */
function getUserIdFromSession(req) {
  const id = req.session?.userId;
  return id != null ? Number(id) : null;
}

/**
 * Signed cookie auth (cookie-parser signed cookie, separate from session id).
 */
function getUserIdFromSignedCookie(req) {
  const raw = req.signedCookies?.auth_uid;
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/**
 * Accepts any of: server session, signed uid cookie, or JWT Bearer.
 */
function requireAuth(req, res, next) {
  const fromSession = getUserIdFromSession(req);
  const fromCookie = getUserIdFromSignedCookie(req);
  const fromJwt = getUserIdFromJwt(req);
  const userId = fromSession ?? fromCookie ?? fromJwt;
  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  req.auth = { userId, via: fromSession ? "session" : fromCookie ? "cookie" : "jwt" };
  req.userId = userId;
  return next();
}

function requireSessionOnly(req, res, next) {
  const userId = getUserIdFromSession(req);
  if (!userId) {
    return res.status(401).json({ error: "Session required" });
  }
  req.auth = { userId, via: "session" };
  req.userId = userId;
  return next();
}

function requireSignedCookieOnly(req, res, next) {
  const userId = getUserIdFromSignedCookie(req);
  if (!userId) {
    return res.status(401).json({ error: "Signed cookie required" });
  }
  req.auth = { userId, via: "cookie" };
  req.userId = userId;
  return next();
}

function requireJwtOnly(req, res, next) {
  const userId = getUserIdFromJwt(req);
  if (!userId) {
    return res.status(401).json({ error: "JWT required" });
  }
  req.auth = { userId, via: "jwt" };
  req.userId = userId;
  return next();
}

module.exports = {
  jwtSecret,
  getUserIdFromJwt,
  getUserIdFromSession,
  getUserIdFromSignedCookie,
  requireAuth,
  requireSessionOnly,
  requireSignedCookieOnly,
  requireJwtOnly,
};
