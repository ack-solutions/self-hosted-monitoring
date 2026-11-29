# Roadmap

These are possible future improvements. They are ideas for later versions, not known defects.

- Distributed job scheduling, with each check processed exactly once.
- Recovery when the worker stops.
- Confirming a failure before opening an incident.
- Safe handling of incidents when several updates happen at the same time.
- Removing duplicate alerts.
- Monitoring from more than one location.
- Data retention and historical summaries.
- Database partitioning.
- Safe migrations for large databases.
- Grouping related monitors.
- Maintenance windows.
- Live, consistent dashboard updates.
- Multiple tenants.
- Public status pages.
- SLA reporting.

Security improvements beyond the current baseline may also be added. Known critical security problems are always fixed and are never postponed.

## How work is planned

After each release, the team reviews the actual code and records real limitations and new requirements in the [engineering backlog](engineering-backlog.md). Each item states the affected files, the evidence, how to reproduce the problem where relevant, the expected behaviour, constraints, dependencies, acceptance criteria and tests.

- Verified defects are kept separate from proposed features.
- Large items are split into smaller changes that can each be tested on their own.
- Every change must keep the product working.
- Security findings that could help an attacker are reported privately and are never posted in public issues.
