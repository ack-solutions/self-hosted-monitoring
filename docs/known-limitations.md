# Known limitations

These are deliberate MVP boundaries or verified gaps in the current implementation. Planned work is described in the [engineering backlog](engineering-backlog.md).

- **Single instance.** One API and one worker process are supported. Rate limits are stored in API memory, and schedule reconciliation assumes one API.
- **One failed check marks a monitor down.** There is no confirmation retry, so a single network blip opens an incident.
- **No notifications.** Incidents are shown in the interface only; no email, chat or webhook alerts are sent.
- **Check results are kept forever.** There is no retention or aggregation; storage grows with the number of monitors and their frequency.
- **Uptime counts checks, not time.** Each completed check has equal weight within the period. Periods without checks are excluded.
- **Stale status is not flagged.** If the worker stops, monitors keep their last status; only "Last check" shows how old it is.
- **Scheduling drift is not measured.** The check time is when the worker started the check, not when it was due.
- **Status checks only.** Only one expected status code is supported; response bodies, headers and certificate expiry are not checked.
- **Deleting a monitor deletes its history and incidents.**
- **One administrator account and role.** No user management, multi-tenancy, SSO or audit log.
- **The interface refreshes every 30 seconds.** There are no live updates.
- **Large initial download.** The production build loads the vendor and chart bundles on every page (about 658 kB and 635 kB minified).
- **Not tested on AMD64 hardware, Safari, Firefox or with screen readers.**
