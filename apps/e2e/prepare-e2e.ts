import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { Redis } from 'ioredis';
import pg from 'pg';
import { e2eEnv } from './e2e-env.ts';

const root = path.resolve(import.meta.dirname, '../..');
const env = e2eEnv();
if (!new URL(env['DATABASE_URL']!).pathname.endsWith('_test')) {
  throw new Error('The end-to-end database name must end in "_test".');
}

const client = new pg.Client({ connectionString: env['DATABASE_URL'] });
await client.connect();
await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
await client.end();

const redis = new Redis(env['REDIS_URL']!, { maxRetriesPerRequest: 1 });
await redis.flushdb();
redis.disconnect();

for (const script of ['migrate.js', 'seed.js']) {
  execFileSync(process.execPath, [path.join(root, 'apps/api/dist/cli', script)], {
    env: { ...process.env, ...env },
    stdio: 'inherit',
  });
}
