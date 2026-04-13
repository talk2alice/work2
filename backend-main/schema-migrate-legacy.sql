-- Run if you already had a `users` table without `password_hash`:

ALTER TABLE user ADD COLUMN password_hash VARCHAR(255) NULL;

-- Set a temporary hash for existing rows (users must use Register or reset passwords):
-- UPDATE users SET password_hash = '$2a$10$replaceWithRealBcryptHash' WHERE password_hash IS NULL;

-- Roles (run if `users` has no `role` column yet):
-- ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user';
-- UPDATE users SET role = 'admin' WHERE id = 1;
