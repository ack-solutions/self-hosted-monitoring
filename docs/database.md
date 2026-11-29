# Database

PostgreSQL 18, accessed through TypeORM 1.1. The schema is created only by migrations (`libs/backend/database/src/migrations`); `synchronize` is always off. Migrations are recorded in the `schema_migrations` table.

## Tables

### users

| Column                                      | Type         | Notes                                                  |
| ------------------------------------------- | ------------ | ------------------------------------------------------ |
| id                                          | uuid PK      | `gen_random_uuid()`                                    |
| email                                       | varchar(254) | Unique; must be lower case (check constraint)          |
| name                                        | varchar(100) |                                                        |
| password_hash                               | varchar(255) | scrypt hash with parameters; never selected by default |
| theme_preference                            | varchar(10)  | `system`, `light` or `dark`                            |
| password_changed_at, created_at, updated_at | timestamptz  |                                                        |

### sessions

| Column                   | Type                            | Notes                                  |
| ------------------------ | ------------------------------- | -------------------------------------- |
| id                       | uuid PK                         |                                        |
| user_id                  | uuid FK → users, cascade delete | Indexed                                |
| token_hash               | char(64)                        | SHA-256 of the cookie token; unique    |
| created_at, last_used_at | timestamptz                     | `last_used_at` drives the idle timeout |
| expires_at               | timestamptz                     | Absolute expiry; indexed               |
| ip_address, user_agent   | varchar                         | Informational                          |

### monitors

| Column                                                                                            | Type        | Notes                                                           |
| ------------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------- |
| id                                                                                                | uuid PK     |                                                                 |
| name, url, method, description                                                                    | varchar     | Method is `GET`, `HEAD` or `POST`                               |
| expected_status                                                                                   | smallint    | 100–599                                                         |
| interval_seconds                                                                                  | integer     | 30–86,400                                                       |
| timeout_ms                                                                                        | integer     | 1,000–60,000 and less than the interval                         |
| enabled                                                                                           | boolean     | `false` exactly when status is `paused`                         |
| status                                                                                            | varchar(10) | `pending`, `up`, `down`, `paused`; indexed                      |
| status_changed_at                                                                                 | timestamptz | When the status last changed                                    |
| last_checked_at, last_response_time_ms, last_status_code, last_error_category, last_error_message |             | Latest result, kept for fast list views                         |
| created_at, updated_at                                                                            | timestamptz | `updated_at` changes on any row update, including check results |

### check_results

| Column           | Type                               | Notes                                   |
| ---------------- | ---------------------------------- | --------------------------------------- |
| id               | bigint identity PK                 |                                         |
| monitor_id       | uuid FK → monitors, cascade delete |                                         |
| checked_at       | timestamptz                        | When the check started                  |
| status           | varchar(10)                        | `up` or `down`                          |
| status_code      | smallint, nullable                 | Null when no response was received      |
| response_time_ms | integer, nullable                  | Null on timeout                         |
| error_category   | varchar(30), nullable              | Required for `down`, forbidden for `up` |
| error_message    | varchar(500), nullable             | Fixed, sanitised text                   |

Indexes: `(monitor_id, checked_at DESC)` for history and statistics, `(checked_at)` for dashboard aggregates.

### incidents

| Column                        | Type                               | Notes                                                                  |
| ----------------------------- | ---------------------------------- | ---------------------------------------------------------------------- |
| id                            | uuid PK                            |                                                                        |
| monitor_id                    | uuid FK → monitors, cascade delete | Indexed                                                                |
| started_at                    | timestamptz                        | Indexed (descending)                                                   |
| resolved_at                   | timestamptz, nullable              | Must not be earlier than `started_at`                                  |
| resolution                    | varchar(20), nullable              | `recovered` or `monitor_paused`; set exactly when `resolved_at` is set |
| cause_category, cause_message | varchar, nullable                  | Copied from the failing check                                          |

`uq_incidents_one_open_per_monitor` is a partial unique index on `monitor_id WHERE resolved_at IS NULL`.

### app_settings

A single row (`id = 1`, enforced by a check constraint) with defaults for new monitors: interval, timeout and expected status. The migration inserts it.

## Invariants enforced by the database

- One open incident per monitor.
- `paused` status if and only if the monitor is disabled.
- Timeout shorter than the interval, for monitors and defaults.
- Check results: `up` has no error category; `down` always has one.
- Incident resolution and resolution time are set together.
- Deleting a monitor removes its results and incidents; deleting a user removes their sessions.

## Migrations and seed

```bash
pnpm db:migrate
```

```bash
pnpm db:seed
```

Each migration runs in its own transaction. The seed is idempotent: it creates the administrator only when the `users` table is empty and adds demo monitors only when `SEED_DEMO_MONITORS=true` and no monitors exist.

To add a migration, create a class in `libs/backend/database/src/migrations` with a timestamp prefix and add it to `MIGRATIONS` in `data-source-options.ts`. Write SQL by hand and include a working `down` method.

## Data growth

Check results are kept indefinitely. At a 30-second interval one monitor produces 2,880 rows per day. Retention and aggregation are listed in the [engineering backlog](engineering-backlog.md).
