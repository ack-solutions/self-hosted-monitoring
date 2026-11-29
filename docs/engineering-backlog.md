# Engineering backlog

Prepared on 29 November 2026 after the MVP was built and verified, and updated the same day with the results of a stress and failure-injection review (bulk monitors, bulk history, Redis outages, frozen workers and hostile targets). Every item comes from reviewing the actual code, tests and running system. Nothing here has been implemented. GitHub issues will be created only after approval.

**How to read this document**

- **Verified defects** were observed in the running system or confirmed by reading the code paths cited. They are listed first.
- **Proposed enhancements** add capabilities or reduce risks that have not been observed as failures.
- Each issue states what must be achieved, not how. Effort: **S** up to 1 day, **M** 2–3 days, **L** 4–5 days.
- No item contains sensitive security details; all are suitable for public issues. Security findings that could help an attacker are kept out of this document and handled privately, as described in `SECURITY.md`.

## Summary

| ID     | Title                                                                 | Type        | Area                                  | Effort | Depends on   |
| ------ | --------------------------------------------------------------------- | ----------- | ------------------------------------- | ------ | ------------ |
| BE-1   | Ignore check results that are older than the monitor's current state  | Defect      | Backend, reliability                  | M      | —            |
| BE-2   | Discard check results that started before the monitor was paused      | Defect      | Backend, reliability                  | S      | BE-1         |
| DB-1   | Separate "configuration changed" time from row updates                | Defect      | Database, frontend                    | S      | —            |
| SEC-1  | Remove expired sessions for all users                                 | Defect      | Security, database                    | S      | —            |
| REL-1  | Show monitors whose checks are overdue and detect a stopped worker    | Defect      | Reliability, frontend, infrastructure | M      | —            |
| BE-3   | Editing a monitor can undo a pause, a resume or a recorded check      | Defect      | Backend, data integrity               | M      | —            |
| REL-4  | Monitor changes hang while Redis is unavailable                       | Defect      | Reliability, API                      | M      | —            |
| SCH-2  | Checks are skipped silently and slow targets delay healthy monitors   | Defect      | Scheduling, worker                    | L      | SCH-1        |
| SCH-3  | All monitors with the same interval run in the same second            | Defect      | Scheduling, performance               | S      | —            |
| CHK-1  | A response whose body never finishes is recorded as Up                | Defect      | Checker                               | S      | —            |
| PERF-2 | Dashboard cost grows with every check in the last 24 hours            | Defect      | Performance, database                 | M      | PERF-1       |
| REL-2  | Record each check result at most once when a job is delivered again   | Defect      | Reliability                           | M      | BE-1         |
| REL-3  | Apply schedule changes reliably without waiting for reconciliation    | Enhancement | Architecture, reliability             | M      | REL-4        |
| SCH-1  | Record when each check was due and measure scheduling delay           | Enhancement | Scheduling, reporting                 | M      | REL-2        |
| INC-1  | Confirm a failure before opening an incident                          | Enhancement | Backend, incidents                    | M      | BE-1         |
| INC-2  | Send incident notifications to a webhook                              | Enhancement | Backend, incidents                    | L      | INC-1        |
| PERF-1 | Measure database query performance with realistic data volumes        | Enhancement | Performance, database                 | M      | —            |
| DB-2   | Check result retention policy                                         | Enhancement | Database                              | M      | PERF-1       |
| DB-3   | Pre-aggregated statistics for long time ranges                        | Enhancement | Database, performance                 | L      | DB-2, PERF-1 |
| REP-1  | Time-based uptime with explicit unknown periods                       | Enhancement | Reporting                             | L      | REL-1, SCH-1 |
| SEC-2  | Limit sign-in attempts per account and share limits between instances | Enhancement | Security, scalability                 | M      | —            |
| SEC-3  | Require the current password to change the sign-in email              | Enhancement | Security                              | S      | —            |
| SEC-4  | Session list with sign-out of individual sessions                     | Enhancement | Security, frontend                    | M      | SEC-1        |
| SEC-5  | Audit log of administrative actions                                   | Enhancement | Security                              | M      | —            |
| FE-1   | Load page code and charts only when needed                            | Enhancement | Frontend, performance                 | S      | —            |
| FE-2   | Live status updates in the interface                                  | Enhancement | Frontend, architecture                | L      | REL-1        |
| ARC-1  | Run more than one API instance safely                                 | Enhancement | Architecture, scalability             | L      | REL-3, SEC-2 |
| OPS-1  | Tested database backup and restore procedure                          | Enhancement | Infrastructure                        | M      | —            |

## Development sequences

1. **Check pipeline correctness:** BE-1 → BE-2 → BE-3 → REL-2 → SCH-1 → SCH-2
2. **Incident quality:** BE-1 → INC-1 → INC-2
3. **Operational visibility:** REL-1 → FE-2, and REL-1 + SCH-1 → REP-1
4. **Data growth:** PERF-1 → DB-2 → DB-3
5. **Scaling out:** REL-4 → REL-3, then REL-3 + SEC-2 → ARC-1
6. **Account security:** SEC-1 → SEC-4; SEC-3 and SEC-5 are independent
7. **Independent items:** DB-1, FE-1, OPS-1, SCH-3, CHK-1, PERF-2

---

# Verified defects

## BE-1: Ignore check results that are older than the monitor's current state

**Labels:** backend, reliability, concurrency, defect

**Background.** The monitor's status, the incident list and the dashboard all depend on the most recent check. Operators rely on these to know whether a service is down now.

**Current implementation.** `CheckRecorder.record` (`libs/backend/monitoring/src/check-recorder.ts`) locks the monitor row, inserts the result and then always overwrites `status`, `lastCheckedAt` and the other `last_*` fields with the incoming result. It already guards incident resolution against an earlier `checkedAt` (it clamps `resolvedAt` to `startedAt`), which shows that out-of-order arrival is possible, but the monitor state has no such guard.

**Problem.** Results can arrive out of order: a slow check (close to its timeout) can finish after a later, faster check for the same monitor, for example when the worker catches up after a Redis or worker outage, or after the interval is shortened. The older result then replaces the newer state. The monitor can show "Down" with an old `lastCheckedAt` while the service is up, and an incident can be opened from stale information.

**Reproduction.** Call `CheckRecorder.record` for one monitor with an `up` outcome at 12:01, then with a `down` outcome at 12:00. The monitor ends as `down` with `lastCheckedAt` 12:00, and an incident is opened.

**Expected behaviour.** The monitor's current state and the incident lifecycle reflect the newest completed check by check time. Older results are still kept in the history.

**Constraints.** Must stay correct under the existing row lock and concurrent workers. History and statistics must keep every result.

**Dependencies.** None.

**Acceptance criteria.**

- An older result never changes the monitor's status, `last_*` fields or `statusChangedAt`.
- An older result never opens or resolves an incident.
- Older results still appear in check history and statistics.

**Verification.** Integration tests in `apps/worker/test` for both arrival orders and for concurrent recording of mixed results. Demonstrate the reproduction above before and after.

**Stress review.** Confirmed: a Down result 25 seconds older than a recorded Up result left the monitor Down with the older `lastCheckedAt` and an open incident.

**Effort.** M

## BE-2: Discard check results that started before the monitor was paused

**Labels:** backend, reliability, concurrency, defect

**Background.** Pausing a monitor closes its open incident as "monitor_paused", and resuming starts it again as "pending" with a fresh check.

**Current implementation.** The worker reads the monitor, runs the HTTP check, then records the result. `CheckRecorder` discards a result only if the monitor is disabled at recording time.

**Problem.** If a monitor is paused and resumed while a check is in flight, the in-flight result started before the pause is recorded after the resume. A result from before the pause can then set the status and open an incident immediately after a resume, which contradicts the "pending until the next check" rule.

**Reproduction.** Create a monitor whose target responds after 5 seconds with HTTP 503. Within those 5 seconds, pause and resume it. The monitor becomes `down` from the check that started before the pause.

**Expected behaviour.** Results of checks that started before the most recent pause or resume are not applied to the current state (they may be kept in history if useful for auditing, but must not affect status or incidents).

**Constraints.** Same as BE-1. Must not drop the first legitimate check after a resume.

**Dependencies.** BE-1 (shares the ordering rule).

**Acceptance criteria.**

- The reproduction no longer changes the monitor's status or opens an incident.
- The first check started after a resume is applied normally.

**Verification.** Worker integration test with a delayed local server that pauses and resumes during the check.

**Stress review.** Confirmed: pausing and resuming during a 4-second check that returned 503 left the monitor Down with an open incident 5 seconds after the resume answered "Pending".

**Effort.** S

## DB-1: Separate "configuration changed" time from row updates

**Labels:** database, frontend, data-consistency, defect

**Background.** Operators want to know when a monitor's settings were last changed, for example when investigating why results changed.

**Current implementation.** `monitors.updated_at` is a TypeORM `UpdateDateColumn`. The worker updates the monitor row after every check, so `updated_at` changes every interval. The API returns it as `updatedAt`.

**Problem.** `updatedAt` does not mean "last edited". During the UI review the monitor page showed "Last updated" a few seconds ago for a monitor that had never been edited; the field was removed from the page as a stopgap. API consumers still receive the misleading value.

**Reproduction.** Create a monitor, wait for two checks and fetch `GET /api/v1/monitors/:id` twice; `updatedAt` changes without any edit.

**Expected behaviour.** The API exposes the time of the last configuration change (name, URL, method, expected status, interval, timeout, description, pause or resume), and the monitor page can show it.

**Constraints.** Migration must handle existing rows. Check processing must not change the new value.

**Dependencies.** None.

**Acceptance criteria.**

- Checks do not change the configuration timestamp; edits, pause and resume do.
- The API contract and Swagger describe the field clearly.
- The monitor page shows "Last changed" again with the correct value.

**Verification.** API integration test covering a check and an edit. Migration tested up and down.

**Effort.** S

## SEC-1: Remove expired sessions for all users

**Labels:** security, database, defect

**Background.** Session rows include IP addresses and user agents, and the table should not keep data longer than needed.

**Current implementation.** Expired sessions are deleted only when the same user signs in again (`SessionService.create`) or when an expired token is presented (`SessionService.validate`).

**Problem.** Sessions that expire without being used again (closed browsers, other devices) stay in the database indefinitely if the user does not sign in again from somewhere.

**Reproduction.** Sign in from two browsers, close one, and let the session expire (or set `expires_at` in the past). The row remains until the user signs in again.

**Expected behaviour.** Expired and idle-expired sessions are removed within a defined time, independent of user activity.

**Constraints.** Must not delete active sessions. Must work with a single API instance now and not break with several later.

**Dependencies.** None.

**Acceptance criteria.**

- Expired rows are removed within a documented period.
- The behaviour is covered by a test and documented in `docs/security.md`.

**Verification.** Integration test with expired, idle and active sessions.

**Effort.** S

## REL-1: Show monitors whose checks are overdue and detect a stopped worker

**Labels:** reliability, frontend, infrastructure, defect

**Background.** A monitoring tool must not show "Up" when it has stopped checking.

**Current implementation.** Monitor status is the result of the last check. Nothing compares `lastCheckedAt` with the interval. The worker has no health signal, and its Docker service has no health check.

**Problem.** Observed during development: the stack was stopped for about 13 minutes; afterwards the dashboard and the list still showed the previous status for every monitor. Only the "Last check" time showed the problem. If the worker crashes in production, every monitor keeps reporting its last status with no warning.

**Reproduction.** Run the stack with demo monitors, stop only the worker, and wait several intervals. Monitors keep their status; no warning appears.

**Expected behaviour.** Monitors whose checks are clearly overdue are flagged in the API, the list, the details page and the dashboard. The deployment can detect an unhealthy or missing worker, and the dashboard tells the operator when checks are not running.

**Constraints.** Must not change stored check results. A brief delay (for example a slow check) must not cause false warnings. Must work in development and in `docker-compose.prod.yml`.

**Dependencies.** None. FE-2 and REP-1 build on it.

**Acceptance criteria.**

- With the worker stopped, overdue monitors are marked within a documented time.
- The dashboard shows a clear warning that checks are not running.
- The worker service has a health check in production Compose.
- Restarting the worker clears the warnings after the next checks.

**Verification.** Integration test for overdue detection; end-to-end or manual test that stops and restarts the worker, with screenshots before and after.

**Effort.** M

## BE-3: Editing a monitor can undo a pause, a resume or a recorded check

**Labels:** backend, data-integrity, concurrency, defect

**Background.** A monitor row is changed by several actors: the edit form, the pause and resume actions, and the worker that records each check.

**Current implementation.** `MonitorsService.update` (`apps/api/src/monitors/monitors.service.ts`) loads the monitor, validates the new URL (which can include a DNS lookup), merges the edited fields into the loaded entity and saves the whole entity. Fields the user did not edit, such as `enabled`, `status`, `statusChangedAt` and the `last_*` check fields, are written back from the copy loaded at the start of the request.

**Problem.** Any change committed between the load and the save is overwritten with the old values:

- **Pause during an edit:** the pause request answers "Paused", closes the open incident and removes the schedule, but the row ends as enabled with status Pending. The monitor gets no checks until the next reconciliation and then starts checking again, although the user paused it.
- **Resume during an edit:** the resume request answers "Pending", but the row ends as paused while its schedule exists, so jobs run and are skipped.
- **Check recorded during an edit:** a Down result and its new incident are replaced by the previous Up status and the previous `lastCheckedAt`, so an open incident belongs to a monitor that shows Up.

**Reproduction.** Make the edited URL's DNS lookup take about 300 ms. Send an edit that changes the URL and, while it is waiting, pause the same monitor. In a stress run, all 30 of 30 attempts lost the pause, 30 of 30 lost a resume and 30 of 30 lost a recorded check. Without any added delay, the same sequence still failed 1–2 times in 150 attempts.

**Expected behaviour.** An edit changes only the fields the user edited. A pause, resume or recorded check committed at the same time is never lost, and the API response matches what is stored.

**Constraints.** Must work with the existing worker row lock. Must not make edits fail in normal single-user use.

**Dependencies.** None. Related to BE-1 and BE-2.

**Acceptance criteria.**

- An edit running at the same time as a pause, a resume or a check result never changes `enabled`, `status`, `statusChangedAt` or the `last_*` fields.
- The stored row always matches the last successful API response for pause and resume.

**Verification.** API integration tests that interleave an edit with pause, resume and a recorded result.

**Effort.** M

## REL-4: Monitor changes hang while Redis is unavailable

**Labels:** reliability, api, defect

**Background.** Creating, pausing, resuming and deleting a monitor update PostgreSQL first and then the Redis schedule.

**Current implementation.** The shared Redis client is created with `maxRetriesPerRequest: null` (`libs/backend/monitoring/src/redis-connection.ts`), and the API uses it for the queue. `MonitorsService` wraps the schedule calls in `try/catch` so that a Redis failure is logged and the request still succeeds.

**Problem.** With unlimited retries, a schedule call never fails while Redis is down; it waits until Redis comes back. The `catch` never runs, so the request never returns although the database change is already saved. Behind nginx (30-second read timeout) the user sees a gateway error for a change that was actually made, and retrying a create can produce a duplicate monitor. Requests keep piling up for as long as the outage lasts. REL-3 assumed the user gets a success response in this case, which is not true.

**Reproduction.** Make Redis refuse connections (or drop packets silently), then create or pause a monitor. In a stress run, neither request answered within 20 seconds; the rows were already saved; the create returned 201 only after about 45 seconds, when Redis came back.

**Expected behaviour.** Monitor changes answer within a bounded time while Redis is unavailable, and the response tells the truth about what was saved and whether checks will start.

**Constraints.** PostgreSQL remains the source of truth. `/health` must keep reporting Redis problems as it does now.

**Dependencies.** None. REL-3 builds on it.

**Acceptance criteria.**

- With Redis unavailable, create, pause, resume and delete answer within a documented time limit.
- No change is left saved without the user being told.
- An integration test covers refused connections and a silent network partition.

**Verification.** Integration test with Redis behind a controllable proxy.

**Effort.** M

## SCH-2: Checks are skipped silently and slow targets delay healthy monitors

**Labels:** scheduling, worker, defect

**Background.** Each monitor has a BullMQ job scheduler, and one worker processes all check jobs from one queue with a global concurrency limit (`WORKER_CONCURRENCY`, default 10).

**Current implementation.** The next run of a scheduler is created only when the current run starts, so runs that cannot start on time are dropped. Jobs are taken in arrival order, so fast checks wait behind slow or unresponsive targets.

**Problem.** When the worker is busy, checks are skipped without any log or record, and the monitors pointing at healthy, fast services are affected the most. Users see fewer checks and longer gaps than the configured interval, with nothing that explains why.

**Reproduction.** Measured with the default concurrency of 10:

- 1,000 monitors at 30 seconds (600 fast, 200 responding after 2 seconds, 200 returning 503): only 86.2% of expected checks ran. The fast 503 monitors got 3.0 checks instead of 5.0 in the window, with gaps of up to 60 seconds. Job start delay was 12.6 seconds at p50 and 41.8 seconds at p95.
- 200 monitors where 20 targets never answer (25-second timeout): the 180 healthy monitors were checked every 50 seconds instead of 30; only 72.3% of checks ran.

With concurrency 20, the first case ran 99.7% of checks.

**Expected behaviour.** Missed or late checks are recorded and visible. One group of slow targets cannot reduce the check rate of unrelated monitors below their configured interval while capacity exists.

**Constraints.** Must work with a single worker. Must not hide capacity problems.

**Dependencies.** SCH-1 (measuring delay) helps; REL-1 shows overdue monitors.

**Acceptance criteria.**

- The two scenarios above are repeatable and their results are documented.
- Skipped or late checks are counted and visible to the operator.
- Unresponsive targets no longer push healthy monitors' intervals beyond a documented tolerance at the default settings.

**Verification.** Load scenario with the mixed targets above, run before and after.

**Effort.** L

## SCH-3: All monitors with the same interval run in the same second

**Labels:** scheduling, performance, defect

**Background.** Monitors are often created with the default 60-second or a common 30-second interval.

**Current implementation.** `MonitorScheduler` (`libs/backend/monitoring/src/scheduler.ts`) uses BullMQ `every` schedules, which are aligned to multiples of the interval on the wall clock.

**Problem.** Every monitor with the same interval becomes due in the same second. This creates bursts of load on the worker, the database and any target shared by many monitors, and makes SCH-2 worse.

**Reproduction.** With 1,000 monitors at 30 seconds, more than half of all checks in a run started in a single second of the cycle (2,347 of about 4,300).

**Expected behaviour.** Checks with the same interval are spread over the interval, while each monitor keeps its own steady rhythm.

**Constraints.** A monitor's interval and first check after creation must stay as they are documented now.

**Dependencies.** None.

**Acceptance criteria.**

- With many monitors on one interval, no single second carries more than a documented share of the checks.
- Each monitor is still checked once per interval.

**Verification.** The bulk scenario from SCH-2, recording checks per second.

**Effort.** S

## CHK-1: A response whose body never finishes is recorded as Up

**Labels:** checker, correctness, defect

**Background.** An HTTP check passes when the response status matches the expected status within the timeout.

**Current implementation.** `HttpChecker` (`libs/backend/monitoring/src/http-checker.ts`) reads up to 64 KB of the body and ignores any error while reading it, including the timeout abort. The status code alone then decides the result.

**Problem.** A server that sends the status and headers and then hangs is recorded as Up, with a response time equal to the timeout. Users are told the service is healthy when it cannot finish a response.

**Reproduction.** Point a monitor with a 3-second timeout at a server that returns 200 and then sends the body one byte at a time forever. The result is Up, status 200, response time about 3,004 ms.

**Expected behaviour.** A response that does not complete within the timeout is recorded as Down with the timeout category, unless the 64 KB read limit was reached first.

**Constraints.** Large bodies must still be cut off at the limit without failing the check.

**Dependencies.** None.

**Acceptance criteria.**

- The reproduction records Down with the timeout category.
- A fast response with a body larger than 64 KB is still Up.

**Verification.** Unit tests in `libs/backend/monitoring` with a test server.

**Effort.** S

## PERF-2: Dashboard cost grows with every check in the last 24 hours

**Labels:** performance, database, defect

**Background.** Every open browser tab requests `GET /dashboard/summary` every 30 seconds.

**Current implementation.** `DashboardService` (`apps/api/src/dashboard/dashboard.service.ts`) scans all check results of the last 24 hours twice per request, once for uptime and once for the hourly trend.

**Problem.** The cost of each refresh grows with the number of monitors, and the database does this work for every tab, every 30 seconds.

**Reproduction.** Measured with 2,000 monitors and one day of results (5.76 million rows): one request took 311 ms at the median; 10 parallel requests took about 2.1 seconds. The uptime query used a parallel sequential scan, and the trend query's sort spilled to disk with the default `work_mem`.

**Expected behaviour.** Dashboard response time stays within a documented budget as the number of monitors grows, regardless of how many tabs are open.

**Constraints.** Uptime figures must stay exact for the period they describe.

**Dependencies.** PERF-1 provides the measurement method; DB-3 may use the same work.

**Acceptance criteria.**

- A documented target for dashboard response time at 2,000 monitors, with measurements before and after.

**Verification.** The bulk history scenario at 2,000 monitors.

**Effort.** M

---

# Proposed enhancements

## REL-2: Record each check result at most once when a job is delivered again

**Labels:** reliability, background-jobs, defect

**Background.** BullMQ can deliver a job again if a worker stops before marking it complete (stalled job detection).

**Current implementation.** Check jobs have `attempts: 1`, but stalled-job recovery can still run a job a second time. `check_results` has no link to the job that produced a row.

**Problem.** If the worker stops responding for longer than the 30-second job lock (a paused VM, CPU starvation, or Redis unreachable long enough that the lock cannot be renewed), stalled-job recovery runs the job again while the original run still finishes. Both runs store a result for the same scheduled check, which skews uptime counts. The original run can also report a false timeout, because its timer kept running while the process was frozen, and open an incident.

**Reproduction.** With one worker, freeze the worker process (for example with `SIGSTOP`) for longer than the job lock during a check, then resume it. In the stress review one job stored two results, a false Down (timeout) and an Up, and the worker logged that it could not renew the lock. Killing the worker with `SIGKILL` and restarting it did not produce a duplicate.

**Expected behaviour.** A scheduled check produces at most one stored result, even when its job is processed more than once.

**Constraints.** Must not block legitimate checks. Must be enforced by the database, not only by application logic.

**Dependencies.** BE-1.

**Acceptance criteria.**

- Processing the same job twice stores one result and applies the state change once.
- A test simulates redelivery.

**Verification.** Worker integration test; manual test that kills the worker during processing.

**Effort.** M

## REL-3: Apply schedule changes reliably without waiting for reconciliation

**Labels:** architecture, reliability, enhancement

**Background.** Creating, editing, pausing, resuming and deleting a monitor change both the database and the Redis schedule.

**Current implementation.** `MonitorsService` commits to PostgreSQL and then calls Redis. If the Redis call fails, the error is logged and `ScheduleReconciler` repairs the schedule within five minutes.

**Problem.** For up to five minutes after a schedule change is lost, a new or resumed monitor is not checked, or a paused or deleted monitor keeps its schedule (its jobs are skipped, but they still use worker capacity). The stress review found three ways to lose a change:

- A Redis call that fails after the database commit (today the request hangs instead; see REL-4).
- Redis data loss: after the Redis database was flushed, no monitor was checked for at least 75 seconds while all were shown as enabled.
- A monitor created or resumed while a reconciliation is running: reconciliation compares Redis with a database snapshot taken before the change and removes the new schedule. This was shown by forcing the timing; it was not seen naturally.

**Reproduction.** Flush the Redis database used by the queue and watch check results: none are stored until the next reconciliation. For the reconciliation race, take the database snapshot, create a monitor through the API, then let the reconciliation finish: the new monitor's schedule is removed.

**Expected behaviour.** A schedule change requested through the API is applied as soon as Redis is available, without depending on the periodic reconciliation, and the change is not lost if the API restarts in between.

**Constraints.** PostgreSQL remains the source of truth. No distributed transactions. Reconciliation can remain as a safety net.

**Dependencies.** REL-4. ARC-1 depends on it.

**Acceptance criteria.**

- After Redis returns or loses its data, checks resume within a documented time, well under five minutes.
- A monitor created or resumed during a reconciliation keeps its schedule.
- Pending schedule changes survive an API restart.
- The behaviour is documented in `docs/architecture.md` and decision record 0003 is updated.

**Verification.** Integration test with Redis unavailable during the change.

**Effort.** M

## SCH-1: Record when each check was due and measure scheduling delay

**Labels:** scheduling, reporting, enhancement

**Background.** When the worker is busy or restarting, checks run late. Operators cannot currently see this.

**Current implementation.** `checked_at` is the time the worker started the check. The time the check was due is not stored.

**Problem.** Scheduling delay and missed checks cannot be measured, and REP-1 cannot calculate unknown periods accurately.

**Reproduction.** Set `WORKER_CONCURRENCY=1` with several slow monitors; checks start later than their interval, but nothing records by how much.

**Expected behaviour.** Each result records when it was due as well as when it ran, and the delay can be seen for each monitor and overall.

**Constraints.** Existing rows need a sensible migration. Must not change uptime calculations until REP-1.

**Dependencies.** REL-2 (both concern how a scheduled job maps to a stored result).

**Acceptance criteria.**

- New results store the due time; the API exposes the delay.
- The monitor details page shows recent scheduling delay.

**Verification.** Worker integration test with a deliberately delayed job.

**Effort.** M

## INC-1: Confirm a failure before opening an incident

**Labels:** backend, incident-management, enhancement

**Background.** Short network problems cause single failed checks. Each one currently becomes an incident.

**Current implementation.** One `down` result marks the monitor down and opens an incident. The demo "flapping" monitor opens an incident on every third check.

**Problem.** Incident history is noisy, and recurring short failures make real outages harder to see.

**Reproduction.** Seed the demo monitors and watch "Fixture: flapping" for a few minutes; it opens and resolves an incident repeatedly.

**Expected behaviour.** The administrator can require a number of consecutive failures (per monitor, with a default in settings) before a monitor is marked down and an incident opens. Recovery behaviour is equally clear. The UI shows when a monitor is failing but not yet confirmed down.

**Constraints.** Uptime must still count every failed check. Must remain correct under concurrent results.

**Dependencies.** BE-1.

**Acceptance criteria.**

- With a threshold of 3, two failures do not open an incident and three do.
- The incident start time is defined and documented.
- Existing monitors keep current behaviour until changed.

**Verification.** Worker integration tests for thresholds 1 and 3; end-to-end test with the fixture toggle.

**Effort.** M

## INC-2: Send incident notifications to a webhook

**Labels:** backend, incident-management, enhancement

**Background.** Operators need to know about outages without watching the dashboard. Advanced alert routing is out of scope, but a basic notification is a core monitoring need.

**Current implementation.** Incidents are visible only in the interface.

**Problem.** Outages go unnoticed until someone opens the dashboard.

**Reproduction.** Not applicable.

**Expected behaviour.** The administrator can configure a webhook URL that receives a message when an incident opens and when it closes, with retries on failure and a visible delivery status.

**Constraints.** Webhook URLs must follow the same outbound policy as monitors. A slow or failing webhook must not delay checks. Each event is delivered at least once, and receivers can detect duplicates.

**Dependencies.** INC-1, so confirmed incidents are notified rather than every blip.

**Acceptance criteria.**

- Open and close events are delivered to a test receiver.
- A failing receiver is retried and the failure is visible in the UI.
- Webhooks to blocked addresses are rejected.

**Verification.** Integration tests with the fixture server as receiver; end-to-end test for configuration.

**Effort.** L

## PERF-1: Measure database query performance with realistic data volumes

**Labels:** performance, database, enhancement

**Background.** Check results grow by 2,880 rows per monitor per day at a 30-second interval. The dashboard aggregates all results from the last 24 hours on every refresh (every 30 seconds per open browser).

**Current implementation.** The stress review measured the main queries once with up to 17.3 million results: monitor statistics for 30 days took 34 ms, the last page of check history 28 ms, and incident list page 4,000 took 49 ms. The dashboard was the slowest (see PERF-2). These measurements are not yet repeatable by other developers or recorded in `docs/database.md`.

**Problem.** It is unknown how the dashboard, statistics, history and list queries behave with, for example, 100 monitors and 30 days of data.

**Reproduction.** Not applicable.

**Expected behaviour.** A repeatable way to generate realistic data and record query plans and timings, with documented results and any index changes they justify.

**Constraints.** Data generation must target a non-production database only.

**Dependencies.** None. DB-2 and DB-3 use its results.

**Acceptance criteria.**

- A documented script or command creates the data set.
- `docs/database.md` records plans and timings for each main query, before and after any change.

**Verification.** Results reproducible by another developer.

**Effort.** M

## DB-2: Check result retention policy

**Labels:** database, enhancement

**Background.** Raw results are kept forever (see `docs/known-limitations.md`).

**Current implementation.** No deletion or archiving of `check_results`.

**Problem.** Storage and query cost grow without limit.

**Reproduction.** Not applicable.

**Expected behaviour.** The administrator can set how long raw results are kept. Older results are removed automatically, and the UI states the retention period wherever history and charts are shown.

**Constraints.** Removal must not lock tables for long periods or slow down check recording. Charts and uptime for periods older than the retention period must be honest about missing data.

**Dependencies.** PERF-1.

**Acceptance criteria.**

- Results older than the setting are removed within a documented time.
- Recording checks continues normally during removal.
- The 30-day view explains when part of the range is beyond retention.

**Verification.** Integration test with old and new rows; timing measured with the PERF-1 data set.

**Effort.** M

## DB-3: Pre-aggregated statistics for long time ranges

**Labels:** database, performance, enhancement

**Background.** The 7-day and 30-day views aggregate raw results on every request. With retention (DB-2), long-range history would otherwise be lost.

**Current implementation.** `MonitorHistoryService.stats` and `DashboardService` aggregate `check_results` at request time.

**Problem.** Cost grows with data volume, and long-range history depends on keeping raw rows.

**Reproduction.** Not applicable until PERF-1 shows the cost.

**Expected behaviour.** Long-range statistics come from stored aggregates that stay correct when late or duplicate results arrive, and match raw-data results for the same period.

**Constraints.** Aggregates must be rebuildable from raw data. Must handle BE-1 and REL-2 cases correctly.

**Dependencies.** DB-2, PERF-1.

**Acceptance criteria.**

- For any period still covered by raw data, aggregated and raw results match exactly.
- Long-range responses meet a response time agreed from PERF-1 measurements.

**Verification.** Comparison tests between raw and aggregated results, including late arrivals.

**Effort.** L

## REP-1: Time-based uptime with explicit unknown periods

**Labels:** reporting, enhancement

**Background.** Uptime is currently the share of completed checks that were up (`docs/architecture.md`).

**Current implementation.** Every check has equal weight. Periods without checks are excluded entirely. The dashboard's response-time trend averages all checks, so monitors with short intervals dominate it.

**Problem.** When a monitor's interval changes within the period, checks are weighted unequally. Periods when the worker was not running are invisible in the percentage. Operators cannot tell measured uptime from unknown time.

**Reproduction.** Run a monitor at a 30-second interval for an hour, change it to 1 hour, and compare the reported percentage with the time actually spent down.

**Expected behaviour.** Uptime is reported as measured up time, measured down time and unknown time over the period, with a documented method. Cross-monitor averages are not dominated by check frequency.

**Constraints.** The definition must be documented and consistent between API, dashboard and details page.

**Dependencies.** REL-1 (unknown periods), SCH-1 (due times).

**Acceptance criteria.**

- Documented formula with worked examples in `docs/architecture.md`.
- Tests for interval changes, pauses and worker outages.

**Verification.** Unit tests for the calculation; API tests for the endpoints.

**Effort.** L

## SEC-2: Limit sign-in attempts per account and share limits between instances

**Labels:** security, scalability, enhancement

**Background.** Sign-in is limited to 5 attempts per minute per IP address, stored in API memory.

**Current implementation.** `@nestjs/throttler` with in-memory storage, keyed by client IP.

**Problem.** Attempts from many addresses against one account are not limited by account. Limits reset when the API restarts and would not be shared between several API instances.

**Reproduction.** Send sign-in attempts for one email from different `X-Forwarded-For` addresses with `TRUST_PROXY_HOPS=1`: each address gets its own allowance.

**Expected behaviour.** Repeated failures for one account are limited regardless of source address, without letting an attacker lock the real administrator out indefinitely. Limits survive restarts and are shared between instances.

**Constraints.** The response must not reveal whether an account exists. The administrator must have a documented recovery path.

**Dependencies.** None. ARC-1 depends on it.

**Acceptance criteria.**

- Failures across several addresses for one account are limited.
- Limits persist across an API restart.
- Documented in `docs/security.md`.

**Verification.** API integration tests.

**Effort.** M

## SEC-3: Require the current password to change the sign-in email

**Labels:** security, enhancement

**Background.** The email address is the sign-in identifier.

**Current implementation.** `PATCH /api/v1/profile` changes the email with only a valid session.

**Problem.** Anyone with temporary access to a signed-in browser can change the sign-in email without knowing the password.

**Reproduction.** Sign in, then send `PATCH /api/v1/profile` with a new email and no password; it succeeds.

**Expected behaviour.** Changing the email requires the current password. Name and theme changes do not.

**Constraints.** The settings page must explain the requirement clearly.

**Dependencies.** None.

**Acceptance criteria.**

- Email change without the correct current password is rejected; with it, it succeeds.
- Name and theme updates still work without a password.

**Verification.** API integration and web component tests.

**Effort.** S

## SEC-4: Session list with sign-out of individual sessions

**Labels:** security, frontend, enhancement

**Background.** Sessions record when they were created and last used, plus IP address and browser.

**Current implementation.** There is no way to see active sessions. Other sessions can only be signed out by changing the password.

**Problem.** The administrator cannot check for unexpected sessions or end one without a password change.

**Reproduction.** Not applicable.

**Expected behaviour.** The settings page lists active sessions with useful details and allows signing out any session except the current one, and all other sessions at once.

**Constraints.** Only the owner's sessions are listed. Tokens and hashes are never exposed.

**Dependencies.** SEC-1.

**Acceptance criteria.**

- Ending a session makes its cookie invalid immediately.
- The current session is marked and cannot be ended from the list.

**Verification.** API integration tests; end-to-end test with two browser contexts.

**Effort.** M

## SEC-5: Audit log of administrative actions

**Labels:** security, enhancement

**Background.** Self-hosted tools are often operated by small teams who need to know who changed what.

**Current implementation.** Changes are not recorded beyond the current state of each row.

**Problem.** It is not possible to see when a monitor was paused or deleted, when settings changed, or when the password changed.

**Reproduction.** Not applicable.

**Expected behaviour.** Sign-ins, failed sign-ins, password and email changes, settings changes, and monitor create, edit, pause, resume and delete actions are recorded with time, actor and client address, and can be viewed by the administrator.

**Constraints.** Records must not contain passwords, tokens or other secrets. Writing a record must not make the action fail silently.

**Dependencies.** None.

**Acceptance criteria.**

- Each listed action creates one record.
- A test confirms no secret values are stored.

**Verification.** API integration tests.

**Effort.** M

## FE-1: Load page code and charts only when needed

**Labels:** frontend, performance, enhancement

**Background.** The sign-in page is the first screen on every visit.

**Current implementation.** The production build produces a vendor chunk of 658 kB (201 kB gzip) and a charts chunk of 635 kB (192 kB gzip), measured on 29 November 2026 after the dashboard redesign added the gauge, donut and bar charts. Vite warns that chunks exceed 500 kB. Both load on every page, including sign-in.

**Problem.** Slow first load on mobile networks, and chart code downloaded on pages without charts.

**Reproduction.** Run `pnpm --filter @shm/web build` and inspect the output; open the sign-in page with network throttling.

**Expected behaviour.** Each page downloads only the code it needs, chart code loads only where charts appear, and navigation shows a consistent loading state.

**Constraints.** No regression in behaviour or accessibility; the end-to-end suite must pass.

**Dependencies.** None.

**Acceptance criteria.**

- No chunk exceeds 500 kB minified.
- The sign-in page does not download chart code.
- Before and after sizes recorded in the pull request.

**Verification.** Build output comparison; end-to-end suite.

**Effort.** S

## FE-2: Live status updates in the interface

**Labels:** frontend, architecture, enhancement

**Background.** Lists, details and the dashboard refresh every 30 seconds by polling.

**Current implementation.** TanStack Query polling with `refetchInterval: 30_000`. Relative times such as "25 seconds ago" do not change between refreshes.

**Problem.** A new incident can take up to 30 seconds to appear, different views can briefly disagree, and many open browsers multiply database load (see PERF-1).

**Reproduction.** Open the dashboard and a monitor page side by side and toggle the fixture; the views update at different times.

**Expected behaviour.** Status changes and incidents appear within a few seconds in every open view, with consistent data and a clear indicator when the live connection is lost.

**Constraints.** Must work through the production nginx proxy and degrade to polling when the live connection is unavailable. Must respect authentication.

**Dependencies.** REL-1 (the live channel must also report when checks stop).

**Acceptance criteria.**

- A status change appears in open views within 5 seconds.
- Losing the connection shows a notice and falls back to periodic refresh.

**Verification.** End-to-end test that toggles a fixture and waits for the update without reloading.

**Effort.** L

## ARC-1: Run more than one API instance safely

**Labels:** architecture, scalability, enhancement

**Background.** The MVP supports one API instance (`docs/known-limitations.md`).

**Current implementation.** Every API instance runs `ScheduleReconciler` at startup and every five minutes. Rate limits are in memory.

**Problem.** With several instances, reconciliations run concurrently and can interfere with each other, and rate limits are per instance.

**Reproduction.** Start two API processes against the same database and Redis and observe concurrent reconciliation in the logs.

**Expected behaviour.** Several API instances can run behind a load balancer with consistent scheduling, rate limiting and sessions.

**Constraints.** Distributed scheduling of checks across workers and multi-location monitoring remain out of scope.

**Dependencies.** REL-3, SEC-2.

**Acceptance criteria.**

- Two API instances run without duplicate or lost schedule changes.
- Documented in `docs/deployment.md` with a Compose example.

**Verification.** Integration test or scripted scenario with two instances.

**Effort.** L

## OPS-1: Tested database backup and restore procedure

**Labels:** infrastructure, enhancement

**Background.** All monitor configuration, history and incidents are in the `postgres-data` volume.

**Current implementation.** `docs/deployment.md` recommends backups but provides no tested procedure.

**Problem.** Operators have no verified way to back up and restore, and upgrades carry the risk of data loss.

**Reproduction.** Not applicable.

**Expected behaviour.** A documented, tested backup command and restore command for the production Compose stack, including how to verify a restore.

**Constraints.** Must work while the stack is running. Must not expose the database port.

**Dependencies.** None.

**Acceptance criteria.**

- Backup, wipe and restore of a stack with sample data produces identical monitors, incidents and results.
- Documented in `docs/deployment.md`.

**Verification.** Scripted round trip run in CI or documented manual run with results.

**Effort.** M
