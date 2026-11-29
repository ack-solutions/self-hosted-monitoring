# Self-Hosted Monitoring

Self-Hosted Monitoring checks your websites and APIs at regular intervals and tells you when they go down. You run it on your own server, so all your data stays with you.

![Dashboard with demo monitors](docs/images/dashboard.png)

## What it does

- It checks each HTTP or HTTPS address on a schedule that you set.
- It saves every check with its status code, response time and any error.
- It opens an incident when a monitor goes down and closes it when the monitor recovers.
- It shows a dashboard with uptime, response time charts and current incidents.
- It has one administrator account with sign-in, profile, password change and light or dark theme.

## What you need

Install these tools before you start:

| Tool    | Version                     |
| ------- | --------------------------- |
| Node.js | 24 (24.11 or later)         |
| Docker  | Docker Desktop with Compose |

You do not need to install pnpm separately. Node.js includes Corepack, which runs the correct pnpm version for this project.

## Run the project on your computer

Follow these steps in order. Run every command in a terminal. From Step 2 onwards, run the commands inside the project folder.

**Step 0.** Check that Node.js and Docker are installed. The first command should show version 24 or later, and the second should show a Compose version.

```bash
node -v
```

```bash
docker compose version
```

**Step 1.** Download the code and open the project folder.

```bash
git clone https://github.com/ack-solutions/self-hosted-monitoring.git
```

```bash
cd self-hosted-monitoring
```

**Step 2.** Install the packages.

```bash
corepack pnpm install
```

**Step 3.** Create your local settings file. The sample file already has dummy values that work for local testing, so you do not need to change anything.

```bash
cp .env.example .env
```

**Step 4.** Start PostgreSQL and Redis in Docker. Keep Docker Desktop open while you work.

```bash
corepack pnpm infra:up
```

**Step 5.** Create the database tables.

```bash
corepack pnpm db:migrate
```

**Step 6.** Create the administrator account and four demo monitors.

```bash
corepack pnpm db:seed
```

**Step 7.** Start the app.

```bash
corepack pnpm dev
```

**Step 8.** Open http://localhost:4000 in your browser and sign in with these dummy details:

- Email: `admin@example.com`
- Password: `Admin@123456`

These details are for local testing only. Never use them on a real server.

![Sign-in page](docs/images/sign-in.png)

Two of the demo monitors show as Down on purpose, so that you can see how incidents look. Your project is now running, and you can continue with the testing steps below.

## Get the project ready for testing

Complete the steps above first. The tests use a separate test database, so they do not change your local data.

**Step 9.** Run the unit and integration tests. PostgreSQL and Redis must be running.

```bash
corepack pnpm test
```

**Step 10.** Install the test browser. You only need to do this once.

```bash
corepack pnpm --filter @shm/e2e exec playwright install chromium
```

**Step 11.** Run the browser tests. They build the app and start their own copy on ports 4100, 4101 and 4102, so your running app is not affected.

```bash
corepack pnpm test:e2e
```

**Step 12.** Check the code quality. All three commands should finish without errors.

```bash
corepack pnpm lint
```

```bash
corepack pnpm typecheck
```

```bash
corepack pnpm build
```

If every step passes, the project is ready for testing. Do not run `test` and `test:e2e` at the same time, because both reset the test database. You can read more in [docs/testing.md](docs/testing.md).

## Screenshots

These screenshots were taken on a local setup with the demo monitors from Step 6.

**Monitors list:** every monitor with its status, response time and check interval.

![Monitors list](docs/images/monitors.png)

**Monitor details:** uptime, response time and availability for one monitor.

![Monitor details](docs/images/monitor-details.png)

**Incidents:** every outage with its start time, duration and cause.

![Incidents list](docs/images/incidents.png)

**Add monitor:** the form to add a new website or API to check.

![Add monitor form](docs/images/add-monitor.png)

**Dark theme and mobile view:** the app supports a dark theme and works on small screens.

<p>
  <img src="docs/images/dashboard-dark.png" alt="Dashboard in dark theme" width="68%">
  <img src="docs/images/dashboard-mobile.png" alt="Dashboard on a mobile screen" width="28%">
</p>

## Addresses and ports

| What                   | Address                           |
| ---------------------- | --------------------------------- |
| Web app                | http://localhost:4000             |
| API                    | http://127.0.0.1:4001/api/v1      |
| API documentation      | http://localhost:4000/api/v1/docs |
| Demo test server       | http://127.0.0.1:4002             |
| PostgreSQL (in Docker) | localhost:25432                   |
| Redis (in Docker)      | localhost:26379                   |

The background worker that runs the checks does not use a port. The app uses ports 4000, 4001 and 4002, so they are easy to remember. PostgreSQL and Redis use their usual ports (5432 and 6379) with a 2 in front, so they are unlikely to clash with other projects or with any copy already installed on your computer. To use the API documentation, sign in to the web app first.

## Stop the project

Press `Ctrl+C` in the terminal where the app is running. Then stop PostgreSQL and Redis with this command:

```bash
corepack pnpm infra:down
```

Your data is kept, and it will be there when you start again.

## If something does not work

- If a port is already in use, close the other app that uses it, or change the port in `.env`.
- If the app cannot connect to the database, check that Docker Desktop is running, and then run `corepack pnpm infra:up` again.
- If you cannot sign in, check the email and password in your `.env` file. The account is created only when the database has no users.

You can find more help in [docs/troubleshooting.md](docs/troubleshooting.md).

## Useful commands

| Command                    | What it does                                          |
| -------------------------- | ----------------------------------------------------- |
| `corepack pnpm dev`        | Starts the web app, API, worker and demo test server. |
| `corepack pnpm infra:up`   | Starts PostgreSQL and Redis.                          |
| `corepack pnpm infra:down` | Stops PostgreSQL and Redis.                           |
| `corepack pnpm db:migrate` | Creates or updates the database tables.               |
| `corepack pnpm db:seed`    | Creates the administrator account and demo monitors.  |
| `corepack pnpm test`       | Runs the unit and integration tests.                  |
| `corepack pnpm test:e2e`   | Runs the browser tests.                               |
| `corepack pnpm lint`       | Checks the code for common mistakes.                  |
| `corepack pnpm typecheck`  | Checks TypeScript types.                              |
| `corepack pnpm format`     | Formats the code.                                     |
| `corepack pnpm build`      | Builds every app for production.                      |

## Settings

All settings are in the `.env` file. The local values are in [.env.example](.env.example), and the production values are in [.env.production.example](.env.production.example). These are the settings you are most likely to change:

| Setting                  | What it controls                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `DATABASE_URL`           | This is the PostgreSQL connection address.                                              |
| `REDIS_URL`              | This is the Redis connection address.                                                   |
| `API_PORT`               | This is the port the API listens on. The local sample uses 4001.                        |
| `APP_ORIGIN`             | This is the web app address that is allowed to call the API.                            |
| `ADMIN_EMAIL`            | This is the email of the first administrator account.                                   |
| `ADMIN_PASSWORD`         | This is the password of the first administrator. It must have at least 12 characters.   |
| `SEED_DEMO_MONITORS`     | When this is `true`, the seed command also adds the demo monitors.                      |
| `WORKER_CONCURRENCY`     | This is the number of checks that run at the same time. The default is 10.              |
| `OUTBOUND_ALLOWED_CIDRS` | This lists private network ranges that monitors may check. Keep it empty in production. |

The local sample allows `127.0.0.1` so that the demo monitors can reach the demo test server. Do not copy that value to a real server.

## Deploy on a server with Docker

**Step 1.** Create the production settings file.

```bash
cp .env.production.example .env.production
```

**Step 2.** Open `.env.production` and replace every value marked `CHANGE` with your own secure values.

**Step 3.** Build and start the app.

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

**Step 4.** Create the administrator account. You only need to do this once.

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml run --rm seed
```

**Step 5.** Open the address you set in `APP_ORIGIN`. The default is http://localhost:8080.

Read [docs/deployment.md](docs/deployment.md) before you go live. It explains HTTPS, logs, upgrades and where your data is stored.

## Documentation

- [Architecture](docs/architecture.md) and [decision records](docs/decisions)
- [Database](docs/database.md)
- [Security](docs/security.md)
- [Design system](docs/design-system.md)
- [Testing](docs/testing.md)
- [Deployment](docs/deployment.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Known limitations](docs/known-limitations.md)
- [Engineering backlog](docs/engineering-backlog.md)
- [Contributing](CONTRIBUTING.md) and [Security policy](SECURITY.md)

## Licence

This project uses the MIT licence. See [LICENSE](LICENSE) for details.
