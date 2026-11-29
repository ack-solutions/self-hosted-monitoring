export const E2E = {
  apiPort: 4101,
  webPort: 4100,
  fixturePort: 4102,
  adminEmail: 'e2e-admin@example.com',
  adminPassword: 'e2e-password-not-secret',
};

export const ADMIN_STATE = '.auth/admin.json';

export function e2eEnv(): Record<string, string> {
  const databaseUrl = process.env['TEST_DATABASE_URL'];
  const testRedisUrl = process.env['TEST_REDIS_URL'];
  if (!databaseUrl || !testRedisUrl) {
    throw new Error('TEST_DATABASE_URL and TEST_REDIS_URL must be set (see .env.example).');
  }
  const redis = new URL(testRedisUrl);
  redis.pathname = '/2';
  return {
    NODE_ENV: 'test',
    LOG_LEVEL: 'warn',
    DATABASE_URL: databaseUrl,
    REDIS_URL: redis.toString(),
    API_HOST: '127.0.0.1',
    API_PORT: String(E2E.apiPort),
    APP_ORIGIN: `http://localhost:${E2E.webPort}`,
    COOKIE_SECURE: 'false',
    SWAGGER_ENABLED: 'false',
    OUTBOUND_ALLOWED_CIDRS: '127.0.0.1/32',
    FIXTURE_PORT: String(E2E.fixturePort),
    WORKER_CONCURRENCY: '4',
    ADMIN_EMAIL: E2E.adminEmail,
    ADMIN_PASSWORD: E2E.adminPassword,
    ADMIN_NAME: 'E2E Admin',
    SEED_DEMO_MONITORS: 'false',
    VITE_API_PROXY_TARGET: `http://127.0.0.1:${E2E.apiPort}`,
  };
}
