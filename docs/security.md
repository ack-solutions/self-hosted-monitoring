# Security

This document describes the controls that are implemented and tested. Report vulnerabilities privately as described in [SECURITY.md](../SECURITY.md).

## Authentication and sessions

- Passwords are hashed with scrypt (N = 2^17, r = 8, p = 1, 16-byte salt, 64-byte key), following the OWASP Password Storage Cheat Sheet minimum. Parameters are stored with each hash. Passwords need 12 to 128 characters.
- Sign-in compares against a dummy hash when the email is unknown, and returns the same message for both cases, so the response does not reveal whether an account exists.
- Sessions are server-side. The cookie holds a random 256-bit token; the database stores only its SHA-256 hash.
- Cookie: `HttpOnly`, `SameSite=Strict`, `Path=/`. In production it is `Secure` and uses the `__Host-` prefix.
- Sessions end after `SESSION_TTL_HOURS` (absolute) or `SESSION_IDLE_TIMEOUT_MINUTES` of inactivity. Signing out deletes the session. Changing the password signs out every other session.

## Authorisation

A global guard requires a valid session for every route except sign-in and `/health`. The MVP has one administrator role, so every signed-in user can manage everything.

## Cross-site request forgery

State-changing requests (`POST`, `PATCH`, `PUT`, `DELETE`) are rejected when the `Origin` header is present and not listed in `APP_ORIGIN`, or when `Sec-Fetch-Site` reports a cross-site request. The `SameSite=Strict` cookie is a second layer.

## Rate limiting

- Sign-in and password change: 5 requests per minute per client IP address.
- All other routes: 300 requests per minute per client IP address.

Limits are stored in memory, which is correct for the single API instance this MVP supports. Behind a reverse proxy, set `TRUST_PROXY_HOPS` so the real client IP is used.

## Input validation and errors

- `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`: unknown fields are rejected. JSON bodies are limited to 32 KB (64 KB at nginx).
- Identifiers in paths must be valid UUIDs. Search terms escape `%`, `_` and `\` before use in `ILIKE`. All queries are parameterised.
- Unexpected errors return a generic 500 message; details are logged on the server only.
- Check error messages stored in the database are fixed texts with an error code, never raw exception messages.

## Outbound request policy (SSRF protection)

Monitors make requests to user-supplied URLs, so the worker must not become a way into internal networks.

- Only `http` and `https` URLs are accepted. URLs with a user name or password are rejected.
- Every resolved address must be public unicast. Loopback, private (RFC 1918), carrier-grade NAT, link-local, multicast, reserved, unspecified, IPv6 unique-local, IPv4-mapped, NAT64, 6to4 and Teredo addresses are blocked.
- Validation happens inside the socket's DNS lookup, so the address that is checked is the address that is connected to. This prevents DNS rebinding between validation and connection. Literal IP hosts (including forms such as `0x7f000001`) are checked separately.
- Every redirect target is validated the same way; at most 5 redirects are followed.
- Each check uses a new connection with connect, header and total timeouts. At most 64 KB of the response body is read, and the body is not stored.
- `OUTBOUND_ALLOWED_CIDRS` allows chosen private ranges for monitoring internal services. Cloud metadata addresses (`169.254.169.254`, `fd00:ec2::254`, `100.100.100.200`) remain blocked even when allowlisted.
- The API runs the same checks (including DNS resolution) when a monitor is saved, so the user gets immediate feedback.

The development `.env.example` allows loopback addresses only so the local fixture server works; production defaults allow none.

## HTTP headers

- API: Helmet defaults (CSP, `X-Content-Type-Options`, HSTS, frame protection and others); `X-Powered-By` is removed.
- Web (nginx): `Content-Security-Policy` with `script-src 'self'` and `font-src 'self'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` and `Permissions-Policy`. Styles allow `'unsafe-inline'` because MUI (Emotion) injects style elements at runtime. The theme script is a separate file, so no inline scripts are needed.

## Secrets and configuration

- No secrets are committed. `.env` files are ignored by Git; only examples with placeholder values are tracked.
- Production Compose refuses to start without `POSTGRES_PASSWORD` and `APP_ORIGIN`. Administrator credentials are passed only to the one-off `seed` container.
- Swagger is off by default in production.
- Containers run as non-root users (`node` for the API and worker, an unprivileged nginx for the web image). PostgreSQL and Redis are not published to the host in production.

## Dependency checks

CI runs `pnpm audit --prod --audit-level high`. pnpm only runs install scripts for packages listed in `allowBuilds` (`pnpm-workspace.yaml`). On 29 November 2026 the audit reported no known vulnerabilities.

## Tests covering these controls

- `libs/backend/monitoring/src/outbound-policy.spec.ts` and `http-checker.spec.ts`: blocked ranges, alternative IP notations, DNS-resolved private hosts, redirects to metadata addresses, allowlist and metadata override.
- `apps/api/test/api.spec.ts`: unauthenticated access, forged and expired sessions, cookie flags and token hashing, uniform sign-in errors, sign-out revocation, CSRF origin checks, validation, unsafe destinations, password change revoking other sessions, sign-in rate limit.
- `apps/e2e/tests`: sign-in redirect, wrong password, sign-out, blocked metadata URL in the UI.

Hardening beyond this baseline is listed in the [engineering backlog](engineering-backlog.md).
