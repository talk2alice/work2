-- Database: create if needed, then run this against `internshipdb` (or your DB_NAME).

CREATE TABLE IF NOT EXISTS user (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fullname VARCHAR(255) NOT NULL,
  username VARCHAR(255) NOT NULL UNIQUE,
  age INT NULL,
  gender VARCHAR(50) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user'
);

-- Allowed `role` values: 'user' | 'admin'. First self-registration becomes admin (see /auth/register).

-- If you already had `users` without passwords, add the column and backfill before enforcing NOT NULL:
-- ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NULL;
-- UPDATE users SET password_hash = '$2a$10$placeholder' WHERE password_hash IS NULL;
-- ALTER TABLE users MODIFY password_hash VARCHAR(255) NOT NULL;
