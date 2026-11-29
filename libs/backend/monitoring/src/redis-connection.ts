import { Redis } from 'ioredis';

export function createRedisClient(rawUrl: string): Redis {
  const url = new URL(rawUrl);
  if (url.protocol !== 'redis:' && url.protocol !== 'rediss:') {
    throw new Error('REDIS_URL must start with redis:// or rediss://');
  }
  return new Redis(rawUrl, { maxRetriesPerRequest: null, lazyConnect: false });
}
