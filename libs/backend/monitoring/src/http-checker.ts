import { lookup as dnsLookup, type LookupAddress } from 'node:dns';
import type { LookupFunction } from 'node:net';
import type { CheckStatus, ErrorCategory, HttpMethod } from '@shm/shared';
import { Agent, request } from 'undici';
import { OutboundPolicy, OutboundPolicyError, blockedAddressError } from './outbound-policy.js';

export const MAX_REDIRECTS = 5;
export const MAX_BODY_BYTES = 64 * 1024;
const MESSAGE_MAX_LENGTH = 500;
const USER_AGENT = 'SelfHostedMonitoring/0.1 (+uptime check)';

export interface CheckRequest {
  url: string;
  method: HttpMethod;
  expectedStatus: number;
  timeoutMs: number;
}

export interface CheckOutcome {
  status: CheckStatus;
  statusCode: number | null;
  responseTimeMs: number | null;
  errorCategory: ErrorCategory | null;
  errorMessage: string | null;
}

export function createGuardedLookup(policy: OutboundPolicy): LookupFunction {
  return (hostname, options, callback) => {
    dnsLookup(hostname, { ...options, all: true }, (error, addresses: LookupAddress[]) => {
      if (error) {
        callback(error, '', 0);
        return;
      }
      if (addresses.length === 0 || addresses.some((a) => !policy.isAddressAllowed(a.address))) {
        callback(blockedAddressError(), '', 0);
        return;
      }
      if (options.all) {
        (callback as unknown as (err: null, addresses: LookupAddress[]) => void)(null, addresses);
      } else {
        const first = addresses[0]!;
        callback(null, first.address, first.family);
      }
    });
  };
}

export class HttpChecker {
  private readonly lookup: LookupFunction;

  constructor(private readonly policy: OutboundPolicy) {
    this.lookup = createGuardedLookup(policy);
  }

  async check(input: CheckRequest): Promise<CheckOutcome> {
    const startedAt = performance.now();
    const elapsed = () => Math.round(performance.now() - startedAt);
    const signal = AbortSignal.timeout(input.timeoutMs);
    const agent = new Agent({
      connect: { lookup: this.lookup, timeout: input.timeoutMs },
      headersTimeout: input.timeoutMs,
      bodyTimeout: input.timeoutMs,
      pipelining: 0,
    });

    try {
      let url = this.policy.assertUrlAllowed(input.url);
      let method: HttpMethod = input.method;

      for (let hop = 0; ; hop++) {
        const response = await request(url, {
          method,
          dispatcher: agent,
          signal,
          headers: { 'user-agent': USER_AGENT, accept: '*/*' },
        });
        await response.body.dump({ limit: MAX_BODY_BYTES }).catch(() => undefined);

        const status = response.statusCode;
        if (status === input.expectedStatus) {
          return up(status, elapsed());
        }

        const location = headerValue(response.headers['location']);
        if (status >= 300 && status < 400 && location) {
          if (hop >= MAX_REDIRECTS) {
            return down('redirect', `Stopped after ${MAX_REDIRECTS} redirects.`, status, elapsed());
          }
          let next: URL;
          try {
            next = this.policy.assertUrlAllowed(new URL(location, url).toString());
          } catch (error) {
            if (error instanceof OutboundPolicyError) {
              return down(
                'blocked_destination',
                `Redirect not followed: ${error.message}`,
                status,
                elapsed(),
              );
            }
            throw error;
          }
          if (status === 303 || ((status === 301 || status === 302) && method === 'POST')) {
            method = 'GET';
          }
          url = next;
          continue;
        }

        return down(
          'unexpected_status',
          `Expected HTTP ${input.expectedStatus} but received HTTP ${status}.`,
          status,
          elapsed(),
        );
      }
    } catch (error) {
      const timedOut = signal.aborted;
      const { category, message } = timedOut
        ? { category: 'timeout' as const, message: `No response within ${input.timeoutMs} ms.` }
        : classifyError(error);
      return down(category, message, null, category === 'timeout' ? null : elapsed());
    } finally {
      await agent.destroy().catch(() => undefined);
    }
  }
}

function up(statusCode: number, responseTimeMs: number): CheckOutcome {
  return { status: 'up', statusCode, responseTimeMs, errorCategory: null, errorMessage: null };
}

function down(
  errorCategory: ErrorCategory,
  message: string,
  statusCode: number | null,
  responseTimeMs: number | null,
): CheckOutcome {
  return {
    status: 'down',
    statusCode,
    responseTimeMs,
    errorCategory,
    errorMessage: message.slice(0, MESSAGE_MAX_LENGTH),
  };
}

function headerValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const DNS_CODES = new Set(['ENOTFOUND', 'EAI_AGAIN', 'EAI_FAIL', 'EAI_NODATA', 'EAI_NONAME']);
const CONNECTION_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EPIPE',
  'UND_ERR_SOCKET',
  'UND_ERR_CLOSED',
]);
const TIMEOUT_CODES = new Set([
  'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT',
]);

export function classifyError(error: unknown): { category: ErrorCategory; message: string } {
  const chain = causeChain(error);
  const policyError = chain.find((e) => e instanceof OutboundPolicyError);
  if (policyError) {
    return { category: 'blocked_destination', message: policyError.message };
  }
  for (const item of chain) {
    const code = errorCode(item);
    if (DNS_CODES.has(code)) {
      return { category: 'dns', message: `The host name could not be resolved (${code}).` };
    }
    if (TIMEOUT_CODES.has(code)) {
      return { category: 'timeout', message: `The request timed out (${code}).` };
    }
    if (isTlsCode(code)) {
      return { category: 'tls', message: `The TLS handshake failed (${code}).` };
    }
  }
  for (const item of chain) {
    const code = errorCode(item);
    if (CONNECTION_CODES.has(code)) {
      return { category: 'connection', message: `The connection failed (${code}).` };
    }
  }
  const code = chain.map(errorCode).find((c) => c !== '');
  return {
    category: 'unknown',
    message: code ? `The request failed (${code}).` : 'The request failed for an unknown reason.',
  };
}

function isTlsCode(code: string): boolean {
  return (
    code.startsWith('ERR_TLS') ||
    code.startsWith('ERR_SSL') ||
    code.includes('CERT') ||
    code.includes('SELF_SIGNED')
  );
}

function errorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : '';
}

function causeChain(error: unknown): unknown[] {
  const chain: unknown[] = [];
  let current = error;
  while (current !== undefined && current !== null && chain.length < 6) {
    chain.push(current);
    current = (current as { cause?: unknown }).cause;
  }
  return chain;
}
