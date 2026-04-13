require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const session = require("express-session");

const { createSessionStore } = require("./config/sessionStore");
const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const { requireJwtOnly, requireSignedCookieOnly } = require("./middleware/auth");

const app = express();
app.set("trust proxy", 1);

const port = process.env.PORT || 3000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
const extraOrigins = (process.env.FRONTEND_ORIGINS_EXTRA || "http://127.0.0.1:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const allowedOrigins = new Set([FRONTEND_ORIGIN, ...extraOrigins]);
const devLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.use(
  cors({
    origin(origin, cb) {
      if (!origin) {
        return cb(null, true);
      }
      if (allowedOrigins.has(origin)) {
        return cb(null, true);
      }
      if (process.env.NODE_ENV !== "production" && devLocal.test(origin)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser(process.env.COOKIE_SECRET || "cookie-secret-change"));

const sessionCookieName = process.env.SESSION_COOKIE_NAME || "sid";
const sessionStore = createSessionStore(session);
if (process.env.SESSION_STORE === "mysql" && sessionStore) {
  console.log("Session store: MySQL (table: sessions)");
} else {
  console.log("Session store: memory (set SESSION_STORE=mysql for shared/persistent sessions)");
}

app.use(
  session({
    name: sessionCookieName,
    store: sessionStore,
    secret: process.env.SESSION_SECRET || "session-secret-change",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  }),
);

app.get("/health", (req, res) => {
  res.json({ ok: true, env: process.env.NODE_ENV || "development" });
});

app.use("/auth", authRoutes);
app.use("/", usersRoutes);

app.get("/api/protected/jwt", requireJwtOnly, (req, res) => {
  res.json({ ok: true, via: "jwt", userId: req.userId });
});

app.get("/api/protected/cookie", requireSignedCookieOnly, (req, res) => {
  res.json({ ok: true, via: "signed-cookie", userId: req.userId });
});

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
});

app.listen(port, () => {
  console.log(`API http://localhost:${port}`);
  console.log(`CORS origin: ${FRONTEND_ORIGIN}`);
});
