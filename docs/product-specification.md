# Product specification

Self-Hosted Monitoring is a standalone platform for developers and operations teams to monitor their HTTP services on their own infrastructure. It carries no company-specific branding.

The first version (MVP) serves one administrator, one deployment and one monitoring location. The foundation and the interface are built to a high standard, while the business logic stays simple.

## MVP features

- **Sign-in:** secure sign-in and sign-out, a profile page, and protected pages and API.
- **Dashboard:** counts of monitors that are up, down, pending and paused, active incidents, recent activity, response-time trends and basic uptime.
- **Monitors:** create, edit, pause, resume and delete HTTP and HTTPS monitors. Each monitor has a name, URL, method, expected status, check interval, timeout, description and enabled state. The list supports search, filters and pagination.
- **Checks:** a separate worker schedules and runs the checks. Each check stores its time, status, HTTP code, duration, error category and a safe error message.
- **Monitor details:** configuration, current state, check history, response-time chart, uptime and incidents. The history can be filtered by date and status, and it is paginated.
- **Incidents:** an incident opens when a monitor goes down and is resolved when it recovers. It records the start and end time, the affected monitor and the duration.
- **Settings:** basic profile, preferences and default monitor settings.
- **Honest figures:** the way uptime is calculated, including how missing checks are treated, is clearly defined. Pending states are shown as pending, not as up or down.

## Out of scope for the MVP

The MVP does not include distributed scheduling, multiple monitoring locations, high availability, multiple tenants, single sign-on, public status pages, advanced alert routing, database partitioning, historical roll-ups, dependency correlation, recurring maintenance windows, SLA management or plugins.

Correctness and security are not optional in the MVP. Known limitations are documented in [known-limitations.md](known-limitations.md), and later work is planned from real evidence in the [engineering backlog](engineering-backlog.md).
