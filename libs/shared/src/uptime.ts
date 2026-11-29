import type { UptimeSummary } from './api-types.js';

export function calculateUptime(upChecks: number, downChecks: number): UptimeSummary {
  const total = upChecks + downChecks;
  return {
    upChecks,
    downChecks,
    uptimePercent: total === 0 ? null : Math.round((upChecks / total) * 100_000) / 1_000,
  };
}
