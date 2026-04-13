const express = require("express");
const bcrypt = require("bcryptjs");
const { promise } = require("../config/db");
const { requireAuth } = require("../middleware/auth");
const { attachUser } = require("../middleware/userContext");
const { requireAdmin, requireOwnerOrAdmin } = require("../middleware/roles");

const router = express.Router();

router.use(requireAuth);
router.use(attachUser);

router.get("/users", async (req, res) => {
  try {
    const [rows] = await promise.query(
      "SELECT id, fullname, username, age, gender, role FROM users ORDER BY id ASC",
    );
    return res.status(200).json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
});

router.post("/user", requireAdmin, async (req, res) => {
  try {
    const { fullname, username, age, gender, password } = req.body;
    if (!fullname || !username) {
      return res.status(400).json({ error: "fullname and username are required" });
    }
    const password_hash = password
      ? await bcrypt.hash(password, 10)
      : await bcrypt.hash(Math.random().toString(36), 10);
    const [result] = await promise.query(
      "INSERT INTO users(fullname, username, age, gender, password_hash, role) VALUES (?, ?, ?, ?, ?, 'user')",
      [fullname, username, age ?? null, gender ?? null, password_hash],
    );
    return res.status(201).json({
      id: result.insertId,
      fullname,
      username,
      age,
      gender,
      role: "user",
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Username already exists" });
    }
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
});

router.put("/user/:id", requireOwnerOrAdmin("id"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { fullname, username, age, gender } = req.body;
    const [result] = await promise.query(
      "UPDATE users SET fullname = ?, username = ?, age = ?, gender = ? WHERE id = ?",
      [fullname, username, age ?? null, gender ?? null, id],
    );
    if (!result.affectedRows) {
      return res.status(404).json({ error: "User not found" });
    }
    const [rows] = await promise.query(
      "SELECT id, fullname, username, age, gender, role FROM users WHERE id = ?",
      [id],
    );
    const row = rows[0];
    return res.status(200).json(row);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
});

router.delete("/user/:id", requireOwnerOrAdmin("id"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [result] = await promise.query("DELETE FROM users WHERE id = ?", [id]);
    if (!result.affectedRows) {
      return res.status(404).json({ error: "User not found" });
    }
    return res.status(200).json({ message: "Deleted", id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
