# 0001: Workspace layout and dependency versions

Status: accepted (29 November 2026)

## Context

The agreed stack is pnpm workspaces, Nx, React, Vite, MUI, NestJS, TypeORM, PostgreSQL, Redis, BullMQ, Jest, Vitest and Playwright. The latest releases at the time included several new major versions with compatibility constraints.

## Decision

- **Node.js 24 LTS** (TypeORM 1.1 needs 24.11 or later).
- **pnpm 12.23.0**, pinned in `packageManager` and run through Corepack. It writes lockfile version 9, which Nx 24 reads. Install scripts run only for allowed packages (`allowBuilds`).
- **TypeScript 6.0.3**, not 7.0. Nx 24, typescript-eslint, ts-jest and `@nestjs/swagger` do not yet support TypeScript 7.
- **NestJS 12**, which is ESM-only. Backend packages are ES modules. Jest stays as the backend test runner (NestJS 12's own templates support it) using `--experimental-vm-modules`.
- **BullMQ 6** with an explicitly created `ioredis` client, as BullMQ requires in ES module projects.
- **Nx with package scripts** instead of Nx generators and executors. Each project's `package.json` scripts are its targets; `nx.json` adds caching and build order. This keeps every command runnable without Nx and avoids generated boilerplate.
- Backend libraries are compiled with `tsc -b` and project references. Frontend libraries are source-only. `@shm/shared` exposes both through the `@shm/source` export condition.

## Consequences

- Upgrading to TypeScript 7 waits for the tooling. Jest ESM support depends on an experimental Node.js flag; a CommonJS Nest plugin needs the preload in `test/jest.setup.js`.
- Developers need Corepack (bundled with Node.js 24) or a global pnpm 12.
