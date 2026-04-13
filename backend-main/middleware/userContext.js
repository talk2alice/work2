const { promise } = require("../config/db");

/**
 * Loads the full user row (including `role`) after `requireAuth`.
 */
async function attachUser(req, res, next) {
  if (!req.userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    const [rows] = await promise.query(
      "SELECT id, fullname, username, age, gender, role FROM users WHERE id = ?",
      [req.userId],
    );
    if (!rows.length) {
      return res.status(403).json({ error: "Account not found" });
    }
    req.user = rows[0];
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { attachUser };
