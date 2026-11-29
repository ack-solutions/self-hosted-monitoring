# Troubleshooting

**`pnpm install` fails with "Failed to switch pnpm to v12.23.0"**
An older global pnpm cannot start pnpm 12. Run `corepack enable pnpm`, or prefix commands with `corepack` (for example `corepack pnpm install`).

**`pnpm infra:up` fails with "port is already allocated"**
Another service uses port 25432 or 26379. Set different ports, for example `POSTGRES_HOST_PORT=25433 REDIS_HOST_PORT=26380 pnpm infra:up`, and update `DATABASE_URL`, `REDIS_URL`, `TEST_DATABASE_URL` and `TEST_REDIS_URL` in `.env`.

**The `shm_test` database does not exist**
It is created only when the PostgreSQL volume is first initialised. Create it manually:

```bash
docker compose exec postgres createdb -U shm -O shm shm_test
```

**The API stops at startup with "Invalid API configuration"**
A required variable is missing or invalid; the message names it. Compare `.env` with `.env.example`.

**Sign-in fails with "This request was blocked because it did not come from this application."**
The browser origin is not in `APP_ORIGIN`. In development, open the app at http://localhost:4000 (not 127.0.0.1) or add that origin.

**"Too many sign-in attempts"**
Sign-in allows 5 attempts per minute per IP address. Wait a minute.

**Demo monitors show "Blocked destination"**
`OUTBOUND_ALLOWED_CIDRS` does not include `127.0.0.1/32`. This is the intended production behaviour; for local development use the value from `.env.example` and restart the API and worker.

**Monitors stay "Pending"**
The worker is not running or cannot reach Redis. Check the worker output in `pnpm dev`. Schedules are repaired by the API within five minutes after Redis returns.

**Vite reports "Found another Vite dev process for this project"**
Only one Vite dev server can run per project. Stop the other `pnpm dev` first. The end-to-end tests use `vite preview` and are not affected.

**Production sign-in works on localhost but not on a server**
Production cookies need HTTPS. See [deployment.md](deployment.md#tls).

**Jest reports "Cannot require() ES Module … in a cycle"**
A Nest app is missing `setupFiles: ['<rootDir>/test/jest.setup.js']` in its `jest.config.js`. See [testing.md](testing.md).
