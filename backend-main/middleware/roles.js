function requireAdmin(req, res, next) {
  if (req.user?.role === "admin") {
    return next();
  }
  return res.status(403).json({ error: "Admin only" });
}

/**
 * Allows access when the authenticated user is admin OR the URL param matches their id (e.g. /user/:id).
 */
function requireOwnerOrAdmin(paramName = "id") {
  return (req, res, next) => {
    const targetId = Number(req.params[paramName]);
    if (!Number.isFinite(targetId)) {
      return res.status(400).json({ error: "Invalid id" });
    }
    if (req.user?.role === "admin" || req.user?.id === targetId) {
      return next();
    }
    return res.status(403).json({ error: "You can only change your own record unless you are an admin" });
  };
}

module.exports = { requireAdmin, requireOwnerOrAdmin };
