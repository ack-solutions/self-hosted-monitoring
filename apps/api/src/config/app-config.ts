import { parseAllowedCidrs } from '@shm/monitoring';
import { z } from 'zod';

const booleanString = z.enum(['true', 'false']).transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  API_HOST: z.string().min(1).default('0.0.0.0'),
  API_PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'must be a postgres:// URL'),
  REDIS_URL: z.string().regex(/^rediss?:\/\//, 'must be a redis:// URL'),
  APP_ORIGIN: z.string().min(1),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(12),
  SESSION_IDLE_TIMEOUT_MINUTES: z.coerce.number().int().min(5).max(43_200).default(120),
  COOKIE_SECURE: z.enum(['true', 'false', 'auto']).default('auto'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  SWAGGER_ENABLED: booleanString.optional(),
  OUTBOUND_ALLOWED_CIDRS: z.string().optional(),
});

export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  logLevel: 'error' | 'warn' | 'info' | 'debug';
  host: string;
  port: number;
  databaseUrl: string;
  redisUrl: string;
  allowedOrigins: string[];
  session: {
    ttlMs: number;
    idleTimeoutMs: number;
    cookieName: string;
    cookieSecure: boolean;
  };
  trustProxyHops: number;
  swaggerEnabled: boolean;
  outboundAllowedCidrs: string | undefined;
}

export const APP_CONFIG = Symbol('APP_CONFIG');

export function loadAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid API configuration. ${issues}`);
  }
  const e = parsed.data;
  parseAllowedCidrs(e.OUTBOUND_ALLOWED_CIDRS);

  const allowedOrigins = e.APP_ORIGIN.split(',').map((origin) => {
    const url = new URL(origin.trim());
    return url.origin;
  });
  const cookieSecure =
    e.COOKIE_SECURE === 'auto' ? e.NODE_ENV === 'production' : e.COOKIE_SECURE === 'true';

  return {
    nodeEnv: e.NODE_ENV,
    logLevel: e.LOG_LEVEL,
    host: e.API_HOST,
    port: e.API_PORT,
    databaseUrl: e.DATABASE_URL,
    redisUrl: e.REDIS_URL,
    allowedOrigins,
    session: {
      ttlMs: e.SESSION_TTL_HOURS * 3_600_000,
      idleTimeoutMs: e.SESSION_IDLE_TIMEOUT_MINUTES * 60_000,
      cookieName: cookieSecure ? '__Host-shm_session' : 'shm_session',
      cookieSecure,
    },
    trustProxyHops: e.TRUST_PROXY_HOPS,
    swaggerEnabled: e.SWAGGER_ENABLED ?? e.NODE_ENV !== 'production',
    outboundAllowedCidrs: e.OUTBOUND_ALLOWED_CIDRS,
  };
}
