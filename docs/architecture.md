# Architecture

A modular monolith: one REST API, one background worker and one single-page web app, sharing PostgreSQL and Redis. There are no microservices, no Kubernetes and no event sourcing.

```text
Browser ──HTTPS──► nginx (web image) ──/api──► API (NestJS) ──► PostgreSQL
                                                  │                 ▲
                                                  ▼                 │
                                       Redis (BullMQ schedulers)    │
                                                  │                 │
                                                  ▼                 │
                                         Worker (NestJS) ───────────┘
                                                  │
                                                  ▼
                                    Monitored HTTP(S) endpoints
```

## Workspace

pnpm workspaces with one lockfile; Nx runs and caches tasks and enforces module boundaries through ESLint tags.

| Project       | Path                        | Tags                                 | Purpose                                                                |
| ------------- | --------------------------- | ------------------------------------ | ---------------------------------------------------------------------- |
| `api`         | `apps/api`                  | `scope:backend`, `type:app`          | REST API, authentication, scheduling, migrations and seed CLI          |
| `worker`      | `apps/worker`               | `scope:backend`, `type:app`          | Executes checks and records results and incidents                      |
| `web`         | `apps/web`                  | `scope:frontend`, `type:app`         | React single-page application                                          |
| `fixtures`    | `apps/fixtures`             | `scope:tooling`, `type:app`          | Deterministic local HTTP endpoints for development and tests           |
| `e2e`         | `apps/e2e`                  | `scope:tooling`, `type:e2e`          | Playwright tests against the full stack                                |
| `shared`      | `libs/shared`               | `scope:shared`, `type:util`          | Domain constants, limits, API types, uptime formula                    |
| `database`    | `libs/backend/database`     | `scope:backend`, `type:data`         | TypeORM entities, migrations, data source options                      |
| `monitoring`  | `libs/backend/monitoring`   | `scope:backend`, `type:feature`      | Outbound policy, HTTP checker, check recorder, scheduler, Redis client |
| `ui`          | `libs/frontend/ui`          | `scope:frontend`, `type:ui`          | Theme, design tokens, formatters and shared components                 |
| `data-access` | `libs/frontend/data-access` | `scope:frontend`, `type:data-access` | API client and TanStack Query hooks                                    |

Boundary rules (in `eslint.config.mjs`): frontend and backend code may only use their own scope plus `shared`; `shared` depends on nothing; apps never import other apps.

Backend packages are ES modules (NestJS 12 is ESM-only) and are compiled with `tsc -b` using project references. Frontend libraries are source-only packages consumed by Vite. `shared` serves both: its `@shm/source` export condition points Vite, Vitest and the frontend type checker at the TypeScript source, while Node.js uses the compiled `dist`.

## Request flow

1. The web app calls `/api/v1/*` on its own origin. In development Vite proxies to the API; in production nginx does.
2. Global guards run in order: rate limit, origin check (CSRF protection), session check. Routes are private unless marked `@Public()` (sign-in and health only).
3. `ValidationPipe` rejects unknown fields and invalid values; every error is returned as `{ statusCode, error, message, details? }`.

## Monitoring flow

1. Creating or resuming a monitor saves it in PostgreSQL, then upserts a BullMQ job scheduler `monitor:<id>` that adds a `check` job every `intervalSeconds`. The first job is added immediately.
2. The worker receives the job, reads the monitor from the database, and skips it if the monitor was deleted or paused. The job carries only the monitor ID, so edits apply from the next check.
3. `HttpChecker` sends the request through the outbound policy (see [security.md](security.md)) with a per-check timeout and records the outcome.
4. `CheckRecorder` writes the result and applies the incident lifecycle in one transaction that locks the monitor row.
5. Pausing or deleting removes the scheduler. The API reconciles schedulers with the database at startup and every five minutes, so a failed Redis call or a Redis restart is repaired automatically.

The database is the source of truth. Redis holds only schedules and short-lived jobs.

## Monitor status and incident lifecycle

| Status    | Meaning                                               |
| --------- | ----------------------------------------------------- |
| `pending` | Created or resumed; no check has completed since      |
| `up`      | The last completed check returned the expected status |
| `down`    | The last completed check failed                       |
| `paused`  | Checks are stopped (`enabled = false`)                |

- A `down` result opens an incident if the monitor has none open. Further failures do not open more.
- An `up` result resolves the open incident with resolution `recovered`.
- Pausing resolves the open incident with resolution `monitor_paused`, because a paused monitor gives no information about recovery.
- Deleting a monitor deletes its results and incidents.
- Results that arrive after a monitor is paused or deleted are discarded.

A single failed check marks a monitor down; there is no confirmation retry in this MVP (see [known-limitations.md](known-limitations.md)).

## Uptime definition

Uptime is the share of completed checks that were up within the selected period: `up / (up + down)`. Periods without checks (paused, worker stopped, before the monitor existed) are not counted as up or down; with no checks the UI shows "No data" instead of 0% or 100%. Average response time includes successful checks only. Charts use fixed time buckets (15 minutes for 24 hours, 2 hours for 7 days, 6 hours for 30 days), and empty buckets are shown as gaps.

## Correctness under concurrency and retries

- One open incident per monitor is guaranteed by a partial unique index, and the recorder locks the monitor row (`SELECT … FOR UPDATE`) so concurrent results and pause requests are serialised. A test records eight failures concurrently and asserts a single incident.
- Check jobs are not retried. A failed HTTP check is a normal `down` result; a job only fails on infrastructure errors (for example, the database is unavailable). The transaction then rolls back and nothing partial is written.
- The timeout must be shorter than the interval (validated in the API, the web form and a database constraint), so checks for one monitor normally do not overlap.

The limits of this single-instance design are listed in [known-limitations.md](known-limitations.md) and the [engineering backlog](engineering-backlog.md).

## Configuration

Each app validates its environment with Zod at startup and fails fast with a clear message. See the environment table in the [README](../README.md).
