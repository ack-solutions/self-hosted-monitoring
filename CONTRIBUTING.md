# Contributing

Thank you for helping to improve Self-Hosted Monitoring. Please read this page before you open a pull request.

## Before you start

- For a large change, open an issue first so that we can agree on the approach.
- Read the [product specification](docs/product-specification.md), [architecture](docs/architecture.md) and [UI/UX requirements](docs/ui-ux.md) before you change how something works.
- Follow the [README](README.md) to set up the project on your computer.

## Coding rules

- Use pnpm only. Keep one lockfile for the whole workspace, and run tasks through Nx.
- Keep the boundaries between the apps and libraries clear. Shared code belongs in `libs/`.
- Pin package versions to stable releases, and use the Node.js LTS version from `.nvmrc`.
- Use strict TypeScript, ESLint and Prettier. Give variables, functions and files meaningful names.
- Validate every API input with a DTO, and handle errors in the same way across the project.
- Keep abstractions simple. Do not add code, comments or TODOs that are not needed.
- Change the database only through migrations. Never use automatic schema sync in production.
- Use the shared theme and components from `libs/frontend/ui` instead of one-off styles.
- Never commit secrets, passwords or real customer data.

## Before you open a pull request

Run these checks and make sure all of them pass:

```bash
pnpm format:check
```

```bash
pnpm lint
```

```bash
pnpm typecheck
```

```bash
pnpm test
```

```bash
pnpm build
```

If your change affects what users see, also run `pnpm test:e2e`.

## Pull requests

- Keep each pull request focused on one change, and keep existing behaviour working where you can.
- Add tests for bug fixes and new features.
- Update the documentation when behaviour, settings or commands change.
- Write clear commit messages in the [Conventional Commits](https://www.conventionalcommits.org/) style, for example `fix: show the correct uptime after a pause`.
- In the pull request, explain what you changed and how you tested it.

## Security and licences

Never publish secrets or details of a security weakness in an issue or pull request. Report security problems privately, as described in [SECURITY.md](SECURITY.md). This project uses the MIT licence, so respect the licences of any third-party code you add.
