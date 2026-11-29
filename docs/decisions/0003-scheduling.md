# 0003: Scheduling with BullMQ job schedulers

Status: accepted (29 November 2026)

## Decision

Each enabled monitor has one BullMQ job scheduler (`monitor:<id>`) that adds a check job at its interval. The API creates, updates and removes schedulers; the worker processes jobs. The database is the source of truth: jobs carry only the monitor ID, the worker re-reads the monitor, and the API reconciles schedulers with the database at startup and every five minutes. Check jobs are not retried.

## Reasons

- No custom scheduler loop; Redis keeps schedules across worker restarts.
- Reconciliation repairs differences after Redis data loss or a failed Redis call, without distributed transactions.
- Not retrying avoids recording an outdated result after a newer check.

## Consequences

Between a failed Redis call and the next reconciliation (up to five minutes), a monitor's schedule can be missing or stale. Multiple API instances would reconcile concurrently. Both are recorded in the engineering backlog.
