import { describe, expect, it } from 'vitest';
import { monitorFormSchema } from './monitor-form-schema.js';

const valid = {
  name: 'API',
  url: 'https://example.com/health',
  method: 'GET' as const,
  expectedStatus: 200,
  intervalSeconds: 60,
  timeoutMs: 10_000,
  description: '',
  enabled: true,
};

const messages = (input: object) => {
  const result = monitorFormSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('monitorFormSchema', () => {
  it('accepts valid input', () => {
    expect(messages(valid)).toEqual([]);
  });

  it('requires a full HTTP or HTTPS URL', () => {
    expect(messages({ ...valid, url: 'example.com' })).toContain(
      'Enter a full URL that starts with http:// or https://.',
    );
    expect(messages({ ...valid, url: 'ftp://example.com' })).toContain(
      'Enter a full URL that starts with http:// or https://.',
    );
  });

  it('keeps the timeout below the interval', () => {
    expect(messages({ ...valid, intervalSeconds: 30, timeoutMs: 30_000 })).toContain(
      'The timeout must be shorter than the check interval.',
    );
  });

  it('enforces the shared limits', () => {
    expect(messages({ ...valid, intervalSeconds: 10 })).toContain(
      'The check interval must be at least 30 seconds.',
    );
    expect(messages({ ...valid, expectedStatus: 700 })).toContain(
      'The expected status must be at most 599.',
    );
  });
});
