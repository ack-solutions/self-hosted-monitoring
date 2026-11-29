export const MONITOR_STATUSES = ['pending', 'up', 'down', 'paused'] as const;
export type MonitorStatus = (typeof MONITOR_STATUSES)[number];

export const CHECK_STATUSES = ['up', 'down'] as const;
export type CheckStatus = (typeof CHECK_STATUSES)[number];

export const HTTP_METHODS = ['GET', 'HEAD', 'POST'] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];

export const ERROR_CATEGORIES = [
  'timeout',
  'dns',
  'connection',
  'tls',
  'unexpected_status',
  'redirect',
  'blocked_destination',
  'unknown',
] as const;
export type ErrorCategory = (typeof ERROR_CATEGORIES)[number];

export const INCIDENT_RESOLUTIONS = ['recovered', 'monitor_paused'] as const;
export type IncidentResolution = (typeof INCIDENT_RESOLUTIONS)[number];

export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export const STATS_RANGES = ['24h', '7d', '30d'] as const;
export type StatsRange = (typeof STATS_RANGES)[number];

export const MONITOR_LIMITS = {
  nameMaxLength: 100,
  urlMaxLength: 2048,
  descriptionMaxLength: 500,
  intervalMinSeconds: 30,
  intervalMaxSeconds: 86_400,
  timeoutMinMs: 1_000,
  timeoutMaxMs: 60_000,
  expectedStatusMin: 100,
  expectedStatusMax: 599,
} as const;

export const MONITOR_DEFAULTS = {
  method: 'GET' as HttpMethod,
  intervalSeconds: 60,
  timeoutMs: 10_000,
  expectedStatus: 200,
} as const;

export const PASSWORD_RULES = {
  minLength: 12,
  maxLength: 128,
} as const;

export const PAGINATION = {
  defaultPageSize: 20,
  maxPageSize: 100,
} as const;
