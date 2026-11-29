import { createDataSourceOptions } from '@shm/database';
import { Redis } from 'ioredis';
import { DataSource } from 'typeorm';

export function testUrls(): { databaseUrl: string; redisUrl: string } {
  const databaseUrl = process.env['TEST_DATABASE_URL'];
  const redisUrl = process.env['TEST_REDIS_URL'];
  if (!databaseUrl || !redisUrl) {
    throw new Error('TEST_DATABASE_URL and TEST_REDIS_URL must be set (see .env.example).');
  }
  if (!new URL(databaseUrl).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must point to a database whose name ends in "_test".');
  }
  const redisDb = new URL(redisUrl).pathname.slice(1);
  if (redisDb === '' || redisDb === '0') {
    throw new Error('TEST_REDIS_URL must select a Redis database other than 0, for example /1.');
  }
  return { databaseUrl, redisUrl };
}

export async function resetDatabase(databaseUrl: string): Promise<void> {
  const dataSource = new DataSource(createDataSourceOptions({ url: databaseUrl }));
  await dataSource.initialize();
  try {
    await dataSource.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await dataSource.runMigrations({ transaction: 'each' });
  } finally {
    await dataSource.destroy();
  }
}

export async function flushRedis(redisUrl: string): Promise<void> {
  const client = new Redis(redisUrl, { maxRetriesPerRequest: 1 });
  try {
    await client.flushdb();
  } finally {
    client.disconnect();
  }
}
