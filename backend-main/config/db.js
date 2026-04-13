const mysql = require("mysql2");
require("dotenv").config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME || "internshipdb",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const promise = pool.promise();

pool.getConnection((err, conn) => {
  if (err) {
    console.error("MySQL pool error:", err.code || "", err.message);
    console.error("Check DB is running, database exists, and credentials in .env match.");
    return;
  }
  conn.release();
  console.log("MySQL pool ready");
});

module.exports = { pool, promise };
