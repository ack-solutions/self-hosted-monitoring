import { parseAllowedCidrs } from '@shm/monitoring';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'must be a postgres:// URL'),
  REDIS_URL: z.string().regex(/^rediss?:\/\//, 'must be a redis:// URL'),
  WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(100).default(10),
  OUTBOUND_ALLOWED_CIDRS: z.string().optional(),
});

export interface WorkerConfig {
  logLevel: 'error' | 'warn' | 'info' | 'debug';
  databaseUrl: string;
  redisUrl: string;
  concurrency: number;
  outboundAllowedCidrs: ReturnType<typeof parseAllowedCidrs>;
}

export const WORKER_CONFIG = Symbol('WORKER_CONFIG');

export function loadWorkerConfig(env: NodeJS.ProcessEnv = process.env): WorkerConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid worker configuration. ${issues}`);
  }
  const e = parsed.data;
  return {
    logLevel: e.LOG_LEVEL,
    databaseUrl: e.DATABASE_URL,
    redisUrl: e.REDIS_URL,
    concurrency: e.WORKER_CONCURRENCY,
    outboundAllowedCidrs: parseAllowedCidrs(e.OUTBOUND_ALLOWED_CIDRS),
  };
}
