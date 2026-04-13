require("dotenv").config();

/** @param {typeof import("express-session")} sessionModule */
function createSessionStore(sessionModule) {
  if (process.env.SESSION_STORE !== "mysql") {
    return undefined;
  }
  try {
    const MySQLStore = require("express-mysql-session")(sessionModule);
    return new MySQLStore({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD ?? "",
      database: process.env.DB_NAME || "internshipdb",
      createDatabaseTable: true,
      schema: { tableName: "sessions" },
    });
  } catch (err) {
    console.error("express-mysql-session failed; using in-memory sessions:", err.message);
    return undefined;
  }
}

module.exports = { createSessionStore };
