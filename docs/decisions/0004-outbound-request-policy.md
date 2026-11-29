# 0004: Outbound request policy

Status: accepted (29 November 2026)

## Decision

Monitors may contact public unicast addresses only. Validation runs inside the DNS lookup used by the socket, and on every redirect. Private ranges can be allowed with `OUTBOUND_ALLOWED_CIDRS`; cloud metadata addresses never can. The fixture server for development is reached by allowing loopback in the development environment file only.

## Reasons

Checking a URL once and then letting the HTTP client resolve it again is open to DNS rebinding. Validating the address that is actually connected to closes that gap. An explicit allowlist keeps private-network monitoring possible as a controlled capability.

See [security.md](../security.md) for the full list of blocked ranges and tests.
