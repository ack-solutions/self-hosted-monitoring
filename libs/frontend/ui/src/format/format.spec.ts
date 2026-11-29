import { describe, expect, it } from 'vitest';
import {
  formatDuration,
  formatInterval,
  formatRelativeTime,
  formatResponseTime,
  formatUptime,
} from './format.js';

describe('formatters', () => {
  it('formats durations compactly', () => {
    expect(formatDuration(0)).toBe('0s');
    expect(formatDuration(45_000)).toBe('45s');
    expect(formatDuration(12 * 60_000 + 5_000)).toBe('12m 5s');
    expect(formatDuration(3 * 3_600_000)).toBe('3h');
    expect(formatDuration(2 * 86_400_000 + 4 * 3_600_000)).toBe('2d 4h');
  });

  it('shows "No data" instead of a misleading percentage', () => {
    expect(formatUptime(null)).toBe('No data');
    expect(formatUptime(100)).toBe('100%');
    expect(formatUptime(99.95)).toBe('99.95%');
    expect(formatUptime(66.667)).toBe('66.67%');
    expect(formatUptime(0)).toBe('0%');
  });

  it('formats response times and intervals', () => {
    expect(formatResponseTime(null)).toBe('—');
    expect(formatResponseTime(245)).toBe('245 ms');
    expect(formatResponseTime(12_345)).toBe('12.3 s');
    expect(formatInterval(30)).toBe('Every 30 seconds');
    expect(formatInterval(60)).toBe('Every minute');
    expect(formatInterval(300)).toBe('Every 5 minutes');
    expect(formatInterval(7_200)).toBe('Every 2 hours');
  });

  it('formats relative times', () => {
    const now = Date.parse('2026-01-01T12:00:00Z');
    expect(formatRelativeTime('2026-01-01T11:59:55Z', now)).toBe('just now');
    expect(formatRelativeTime('2026-01-01T11:58:00Z', now)).toMatch(/2 minutes ago/);
  });
});
