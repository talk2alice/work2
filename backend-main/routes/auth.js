const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { promise } = require("../config/db");
const { jwtSecret, requireAuth, requireSessionOnly } = require("../middleware/auth");

const router = express.Router();

const COOKIE_NAME = "auth_uid";
const SALT_ROUNDS = 10;

function cookieOptions() {
  return {
    httpOnly: true,
    signed: true,
    maxAge: 24 * 60 * 60 * 1000,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}

router.post("/register", async (req, res) => {
  try {
    const { fullname, username, password, age, gender } = req.body;
    if (!fullname || !username || !password) {
      return res.status(400).json({ error: "fullname, username, and password are required" });
    }
    const [existing] = await promise.query("SELECT id FROM users WHERE username = ?", [username]);
    if (existing.length) {
      return res.status(409).json({ error: "Username already taken" });
    }
    const [countRows] = await promise.query("SELECT COUNT(*) AS c FROM users");
    const cnt = Number(countRows[0]?.c ?? 0);
    const role = cnt === 0 ? "admin" : "user";
    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const [result] = await promise.query(
      "INSERT INTO users (fullname, username, age, gender, password_hash, role) VALUES (?, ?, ?, ?, ?, ?)",
      [fullname, username, age ?? null, gender ?? null, password_hash, role],
    );
    return res.status(201).json({
      id: result.insertId,
      fullname,
      username,
      age,
      gender,
      role,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || "Registration failed" });
  }
});

async function findUserByUsername(username) {
  const [rows] = await promise.query(
    "SELECT id, fullname, username, age, gender, password_hash, role FROM users WHERE username = ?",
    [username],
  );
  return rows[0] || null;
}

router.post("/login/session", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "username and password required" });
    }
    const user = await findUserByUsername(username);
    if (!user || !user.password_hash) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: 0 });
    req.session.regenerate((regErr) => {
      if (regErr) {
        return res.status(500).json({ error: "Could not create session" });
      }
      req.session.userId = user.id;
      req.session.username = user.username;
      return res.json({
        message: "Session login OK",
        user: {
          id: user.id,
          fullname: user.fullname,
          username: user.username,
          age: user.age,
          gender: user.gender,
          role: user.role,
        },
        auth: "session",
      });
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || "Login failed" });
  }
});

router.post("/login/cookie", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "username and password required" });
    }
    const user = await findUserByUsername(username);
    if (!user || !user.password_hash) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    req.session.destroy((destroyErr) => {
      if (destroyErr) {
        return res.status(500).json({ error: "Could not switch auth mode" });
      }
      res.cookie(COOKIE_NAME, String(user.id), cookieOptions());
      return res.json({
        message: "Signed cookie set",
        user: {
          id: user.id,
          fullname: user.fullname,
          username: user.username,
          age: user.age,
          gender: user.gender,
          role: user.role,
        },
        auth: "signed-cookie",
      });
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || "Login failed" });
  }
});

router.post("/login/jwt", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "username and password required" });
    }
    const user = await findUserByUsername(username);
    if (!user || !user.password_hash) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    req.session.destroy((destroyErr) => {
      if (destroyErr) {
        return res.status(500).json({ error: "Could not switch auth mode" });
      }
      res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: 0 });
      const token = jwt.sign(
        { sub: user.id, username: user.username, role: user.role },
        jwtSecret(),
        { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
      );
      return res.json({
        token,
        user: {
          id: user.id,
          fullname: user.fullname,
          username: user.username,
          age: user.age,
          gender: user.gender,
          role: user.role,
        },
        auth: "jwt",
      });
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || "Login failed" });
  }
});

router.post("/logout", (req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: 0 });
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "Could not log out" });
    }
    const sessionName = process.env.SESSION_COOKIE_NAME || "sid";
    res.clearCookie(sessionName, { path: "/" });
    return res.json({ message: "Logged out" });
  });
});

router.get("/me", requireAuth, async (req, res) => {
  try {
    const [rows] = await promise.query(
      "SELECT id, fullname, username, age, gender, role FROM users WHERE id = ?",
      [req.userId],
    );
    if (!rows.length) {
      return res.status(404).json({ error: "User not found" });
    }
    return res.json({ user: rows[0], via: req.auth?.via });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
});

/** Demo: session middleware only (not JWT or signed uid cookie). */
router.get("/demo/session-only", requireSessionOnly, (req, res) => {
  return res.json({ ok: true, message: "Session-only check passed", userId: req.userId });
});

module.exports = router;
