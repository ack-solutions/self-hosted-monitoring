import type { ErrorCategory } from '@shm/shared';

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const timeFormatter = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
const relativeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso));
}

export function formatTime(iso: string): string {
  return timeFormatter.format(new Date(iso));
}

const RELATIVE_STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['second', 60],
  ['minute', 60],
  ['hour', 24],
  ['day', 30],
  ['month', 12],
  ['year', Number.POSITIVE_INFINITY],
];

export function formatRelativeTime(iso: string, now = Date.now()): string {
  let value = (new Date(iso).getTime() - now) / 1000;
  for (const [unit, size] of RELATIVE_STEPS) {
    if (Math.abs(value) < size) {
      if (unit === 'second' && Math.abs(value) < 10) return 'just now';
      return relativeFormatter.format(Math.round(value), unit);
    }
    value /= size;
  }
  return formatDateTime(iso);
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  if (minutes > 0) return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  return `${seconds}s`;
}

export function formatResponseTime(ms: number | null): string {
  if (ms === null) return '—';
  return ms >= 10_000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`;
}

export function formatUptime(percent: number | null): string {
  if (percent === null) return 'No data';
  if (percent === 100) return '100%';
  return `${percent.toFixed(percent >= 99 ? 3 : 2).replace(/\.?0+$/, '')}%`;
}

export function formatInterval(seconds: number): string {
  if (seconds % 3_600 === 0)
    return seconds === 3_600 ? 'Every hour' : `Every ${seconds / 3_600} hours`;
  if (seconds % 60 === 0) return seconds === 60 ? 'Every minute' : `Every ${seconds / 60} minutes`;
  return `Every ${seconds} seconds`;
}

export const ERROR_CATEGORY_LABELS: Record<ErrorCategory, string> = {
  timeout: 'Timeout',
  dns: 'DNS failure',
  connection: 'Connection failed',
  tls: 'TLS error',
  unexpected_status: 'Unexpected status',
  redirect: 'Too many redirects',
  blocked_destination: 'Blocked destination',
  unknown: 'Unknown error',
};
