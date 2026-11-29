# Development requirements

The working setup steps are in the [README](../README.md). This page lists what the development setup must provide.

## Commands

The project root provides these commands: `pnpm install`, `pnpm dev`, `pnpm dev:web`, `pnpm dev:api`, `pnpm dev:worker`, `pnpm build`, `pnpm lint`, `pnpm format`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm db:migrate` and `pnpm db:seed`.

## Environment

- Docker Compose runs PostgreSQL and Redis for local development, and the full stack for production.
- The project supports macOS on ARM64, and AMD64 where practical.
- Development and production settings are kept separate, and no real credentials are stored in the repository.

## Documentation

The README covers the prerequisites, exact Node.js and pnpm versions, settings, ports, cloning, installation, migrations, seed data, the first administrator, dashboard and API documentation access, logs, restarts, volumes, upgrades and troubleshooting. Every step in the README has been tested.

The `docs/` folder covers architecture, database, security, testing, deployment, the design system, the API, troubleshooting, known limitations and design decisions. These documents are updated when the implementation changes.

## Testing

- A local test server provides predictable responses for success, errors, timeouts, temporary failures and recovery.
- Tests cover sign-in, permissions, input validation, outbound request safety, monitor checks, status changes, incidents, the database and the main frontend flows.
- Lint, type checks, tests, builds and end-to-end checks must pass before a change is merged.
- The interface is checked on different screen sizes and in both themes.
- GitHub Actions runs the checks on every push.
