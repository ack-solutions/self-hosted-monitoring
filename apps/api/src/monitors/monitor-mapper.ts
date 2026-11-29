import type { CheckResultEntity, MonitorEntity } from '@shm/database';
import type { CheckResult, Monitor } from '@shm/shared';

export function toMonitor(m: MonitorEntity): Monitor {
  return {
    id: m.id,
    name: m.name,
    url: m.url,
    method: m.method,
    expectedStatus: m.expectedStatus,
    intervalSeconds: m.intervalSeconds,
    timeoutMs: m.timeoutMs,
    description: m.description,
    enabled: m.enabled,
    status: m.status,
    statusChangedAt: m.statusChangedAt.toISOString(),
    lastCheckedAt: m.lastCheckedAt?.toISOString() ?? null,
    lastResponseTimeMs: m.lastResponseTimeMs,
    lastStatusCode: m.lastStatusCode,
    lastErrorCategory: m.lastErrorCategory,
    lastErrorMessage: m.lastErrorMessage,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

export function toCheckResult(c: CheckResultEntity): CheckResult {
  return {
    id: c.id,
    monitorId: c.monitorId,
    checkedAt: c.checkedAt.toISOString(),
    status: c.status,
    statusCode: c.statusCode,
    responseTimeMs: c.responseTimeMs,
    errorCategory: c.errorCategory,
    errorMessage: c.errorMessage,
  };
}
