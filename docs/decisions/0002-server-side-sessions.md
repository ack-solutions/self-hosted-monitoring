# 0002: Server-side sessions instead of JWTs

Status: accepted (29 November 2026)

## Decision

Authentication uses an opaque random token in an `HttpOnly`, `SameSite=Strict` cookie. Only a SHA-256 hash of the token is stored, in the `sessions` table. Sessions have an absolute lifetime and an idle timeout.

## Reasons

- Sign-out and password changes must revoke access immediately, which stateless JWTs cannot do without a deny-list.
- The browser app and the API share one origin, so cookies need no token handling in JavaScript and are not readable by scripts.
- One database lookup per request is negligible at MVP scale.

## Consequences

CSRF protection is needed for cookie authentication; it is provided by origin checks and `SameSite=Strict` (see [security.md](../security.md)).
