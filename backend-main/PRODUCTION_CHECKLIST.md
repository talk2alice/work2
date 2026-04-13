# Production checklist

## Secrets and configuration

- Set strong random values for `SESSION_SECRET`, `COOKIE_SECRET`, and `JWT_SECRET` (never commit real secrets).
- Use environment variables or a secrets manager; keep `.env` out of version control.
- Set `NODE_ENV=production` and `secure: true` cookies only behind HTTPS.
- Restrict `FRONTEND_ORIGIN` (or CORS `origin`) to your real app URL(s).

## Database

- Use a managed MySQL instance with backups, TLS to the DB if supported, and least-privilege DB users.
- Run migrations/schema (`schema.sql`) in a controlled deployment step.
- Prefer a connection pool (already used) and monitor connection limits.

## Sessions

- Default (`SESSION_STORE` unset or `memory`): **sessions are lost on restart** and do not scale across multiple server instances.
- **MySQL sessions**: set `SESSION_STORE=mysql` (same DB credentials as the app). The `sessions` table is created automatically. Suitable for multiple app instances behind a load balancer.
- Alternatively use **Redis** (`connect-redis`) for session storage if you prefer.

## Roles

- `users.role` is `user` or `admin`. The **first registered account** becomes `admin` (bootstrap).
- **POST /user** (create student) is **admin only**. **PUT** and **DELETE /user/:id** allow the **owner** or an **admin**.

## JWT

- Keep expiry short for sensitive apps; consider refresh tokens in a separate httpOnly cookie if you need long-lived sessions.
- Plan for **logout**: JWTs are stateless until expiry unless you maintain a denylist/blocklist or use short-lived tokens + refresh.
- Never put secrets in the JWT payload; only signed claims.

## Cookies

- Use `httpOnly`, `secure`, `sameSite` appropriately (e.g. `lax` or `strict` for same-site; `none` + `secure` only if truly cross-site).
- Signed cookies (`cookie-parser`) only prevent tampering; still use HTTPS and strong secrets.

## HTTP hardening

- Terminate TLS at the load balancer or reverse proxy (nginx, Caddy, cloud LB).
- Add rate limiting on `/auth/*` and brute-force protection.
- Consider `helmet` for security-related HTTP headers.

## Frontend

- Build with `npm run build` and serve static files over HTTPS.
- If the API is on another origin, configure CORS + credentials carefully; prefer same-site deployment or a reverse proxy that unifies origin.

## Operations

- Health check: `GET /health` for load balancers.
- Centralized logging and error monitoring; avoid logging passwords or tokens.
- Regular dependency updates and `npm audit` review.
