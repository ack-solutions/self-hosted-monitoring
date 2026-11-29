import { HTTP_METHODS, MONITOR_LIMITS } from '@shm/shared';
import { z } from 'zod';

const L = MONITOR_LIMITS;

const withUnit = (value: number, unit: string) =>
  unit ? `${value.toLocaleString()} ${unit}` : String(value);

const wholeNumber = (field: string, min: number, max: number, unit = '') =>
  z
    .number({ error: `Enter the ${field}.` })
    .int(`The ${field} must be a whole number.`)
    .min(min, `The ${field} must be at least ${withUnit(min, unit)}.`)
    .max(max, `The ${field} must be at most ${withUnit(max, unit)}.`);

export const monitorFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter a monitor name.')
      .max(L.nameMaxLength, `Use ${L.nameMaxLength} characters or fewer.`),
    url: z
      .string()
      .trim()
      .min(1, 'Enter the URL to check.')
      .max(L.urlMaxLength, `Use ${L.urlMaxLength} characters or fewer.`)
      .refine((value) => {
        try {
          const url = new URL(value);
          return url.protocol === 'http:' || url.protocol === 'https:';
        } catch {
          return false;
        }
      }, 'Enter a full URL that starts with http:// or https://.'),
    method: z.enum(HTTP_METHODS),
    expectedStatus: wholeNumber('expected status', L.expectedStatusMin, L.expectedStatusMax),
    intervalSeconds: wholeNumber(
      'check interval',
      L.intervalMinSeconds,
      L.intervalMaxSeconds,
      'seconds',
    ),
    timeoutMs: wholeNumber('timeout', L.timeoutMinMs, L.timeoutMaxMs, 'ms'),
    description: z
      .string()
      .trim()
      .max(L.descriptionMaxLength, `Use ${L.descriptionMaxLength} characters or fewer.`),
    enabled: z.boolean(),
  })
  .refine((v) => v.timeoutMs < v.intervalSeconds * 1000, {
    path: ['timeoutMs'],
    message: 'The timeout must be shorter than the check interval.',
  });

export type MonitorFormValues = z.infer<typeof monitorFormSchema>;
