import { describe, expect, it } from 'vitest';
import { calculateUptime } from './uptime.js';

describe('calculateUptime', () => {
  it('returns null when there are no completed checks', () => {
    expect(calculateUptime(0, 0)).toEqual({ upChecks: 0, downChecks: 0, uptimePercent: null });
  });

  it('calculates the share of up checks with three decimal places', () => {
    expect(calculateUptime(2, 1).uptimePercent).toBe(66.667);
    expect(calculateUptime(999, 1).uptimePercent).toBe(99.9);
  });

  it('returns 100 and 0 at the extremes', () => {
    expect(calculateUptime(5, 0).uptimePercent).toBe(100);
    expect(calculateUptime(0, 5).uptimePercent).toBe(0);
  });
});
