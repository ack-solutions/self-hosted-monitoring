# Deployment

`docker-compose.prod.yml` runs the complete stack on one host:

| Service    | Image                | Notes                                                              |
| ---------- | -------------------- | ------------------------------------------------------------------ |
| `postgres` | `postgres:18-alpine` | Volume `postgres-data`; not published to the host                  |
| `redis`    | `redis:8-alpine`     | Append-only file, `noeviction`; volume `redis-data`                |
| `migrate`  | `shm-api`            | Applies migrations, then exits; the API and worker wait for it     |
| `seed`     | `shm-api`            | Profile `setup`; run once to create the administrator              |
| `api`      | `shm-api`            | Health check on `/api/v1/health`                                   |
| `worker`   | `shm-worker`         | 70-second stop grace period so running checks can finish           |
| `web`      | `shm-web`            | Unprivileged nginx on port 8080; serves the app and proxies `/api` |

## First deployment

```bash
cp .env.production.example .env.production
```

Replace every `CHANGE` value in `.env.production`. `APP_ORIGIN` must be the exact URL people open, for example `https://monitoring.example.com`.

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml run --rm seed
```

## TLS

Session cookies are `Secure` in production. Browsers accept them on `http://localhost` only; any other host must be served over HTTPS. Put a TLS-terminating proxy (for example Caddy, Traefik or a cloud load balancer) in front of the `web` service. If that proxy is a separate hop in front of nginx, increase `TRUST_PROXY_HOPS` in `docker-compose.prod.yml` so rate limits use the real client IP.

## Operations

View logs:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs -f api worker
```

Restart a service:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml restart worker
```

Upgrade to a new version (migrations run automatically before the API and worker start):

```bash
git pull
```

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

Stop the stack and keep data:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml down
```

Adding `-v` to `down` deletes the database and Redis volumes permanently.

## Building images individually

```bash
docker build --target api -t shm-api .
```

The `worker` and `web` targets work the same way.

## Verified

On 29 November 2026 on macOS (ARM64): all images built; the stack started; the seed created the administrator; through nginx the health check, SPA routing, security headers, sign-in with a `__Host-` secure cookie, and the UI under the production CSP all worked; Swagger returned 404 as intended.

Backups are not automated. Back up the `postgres-data` volume (for example with `pg_dump`) before upgrades.
