import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { ADMIN_STATE, E2E, e2eEnv } from './e2e-env.ts';

const root = path.resolve(import.meta.dirname, '../..');
const env = e2eEnv();
const node = (app: string) => ({
  command: `node ${path.join(root, 'apps', app, 'dist/main.js')}`,
  env,
  reuseExistingServer: false,
  stdout: 'pipe' as const,
  stderr: 'pipe' as const,
});

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: process.env['CI'] ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${E2E.webPort}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        storageState: ADMIN_STATE,
      },
      testIgnore: /mobile|auth\.setup/,
      dependencies: ['setup'],
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], storageState: ADMIN_STATE },
      testMatch: /mobile/,
      dependencies: ['setup'],
    },
  ],
  webServer: [
    { ...node('fixtures'), url: `http://127.0.0.1:${E2E.fixturePort}/status/200` },
    { ...node('api'), url: `http://127.0.0.1:${E2E.apiPort}/api/v1/health` },
    { ...node('worker'), env: { ...env, LOG_LEVEL: 'info' }, wait: { stdout: /Worker started/ } },
    {
      command: `node ${path.join(root, 'apps/web/node_modules/vite/bin/vite.js')} preview ${path.join(root, 'apps/web')} --port ${E2E.webPort} --strictPort`,
      url: `http://localhost:${E2E.webPort}`,
      env,
      reuseExistingServer: false,
    },
  ],
});
