# Testing

| Layer                                 | Tool                     | Location                      | Needs infrastructure              |
| ------------------------------------- | ------------------------ | ----------------------------- | --------------------------------- |
| Shared logic                          | Vitest                   | `libs/shared`                 | No                                |
| Outbound policy and HTTP checker      | Jest                     | `libs/backend/monitoring`     | No (uses local HTTP servers)      |
| API integration                       | Jest + Supertest         | `apps/api/test`               | PostgreSQL and Redis              |
| Worker and incident lifecycle         | Jest                     | `apps/worker/test`            | PostgreSQL                        |
| UI components, formatters, API client | Vitest + Testing Library | `libs/frontend/*`, `apps/web` | No                                |
| End to end                            | Playwright (Chromium)    | `apps/e2e`                    | Full stack, started automatically |

```bash
pnpm infra:up
```

```bash
pnpm test
```

```bash
pnpm test:e2e
```

## Results on 29 November 2026

| Project     | Tests                         |
| ----------- | ----------------------------- |
| shared      | 3 passed                      |
| monitoring  | 43 passed                     |
| ui          | 16 passed                     |
| data-access | 5 passed                      |
| api         | 28 passed                     |
| worker      | 7 passed                      |
| web         | 7 passed                      |
| e2e         | 8 passed (desktop and mobile) |

`pnpm lint`, `pnpm typecheck`, `pnpm build` and `pnpm format:check` also passed.

## Test data and isolation

- Integration tests reset `TEST_DATABASE_URL` (the name must end in `_test`) and flush `TEST_REDIS_URL` (the index must not be 0). The helpers refuse other values.
- API and worker tests run one after another (`--parallel=1`) because they share the test database.
- End-to-end tests reset the same database before starting, use Redis database 2, and run on ports 4100 (web, production build), 4101 (API) and 4102 (fixtures). Most tests reuse one saved session so the suite stays within the sign-in rate limit.

## Fixture server

`apps/fixtures` provides deterministic endpoints on the loopback interface:

| Path                  | Behaviour                                                            |
| --------------------- | -------------------------------------------------------------------- |
| `/status/:code`       | Returns the status code (3xx codes redirect to `/status/200`)        |
| `/delay/:ms`          | Returns 200 after the delay (maximum 30 seconds)                     |
| `/flaky/:key?every=N` | Returns 503 on every Nth request for the key                         |
| `/toggle/:key`        | Returns 200 or 503; change it with `POST /toggle/:key/up` or `/down` |
| `/redirect/:count`    | Redirects `count` times, then returns 200                            |

## Backend tests and ES modules

NestJS 12 is ESM-only, so Jest runs with `--experimental-vm-modules` and ts-jest in ESM mode (`jest.preset.js`). Each Nest app has `test/jest.setup.js`, which loads `@nestjs/common` before the test files. Without it, the CommonJS `@nestjs/throttler` package triggers Jest's `require(esm)` cycle error. This is a test-runner limitation; Node.js itself runs the apps without it.
