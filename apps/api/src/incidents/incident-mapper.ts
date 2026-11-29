import type { IncidentEntity } from '@shm/database';
import type { Incident } from '@shm/shared';

export function toIncident(
  row: IncidentEntity & { monitor?: { name: string } },
  now = new Date(),
): Incident {
  const end = row.resolvedAt ?? now;
  return {
    id: row.id,
    monitorId: row.monitorId,
    monitorName: row.monitor?.name ?? '',
    startedAt: row.startedAt.toISOString(),
    resolvedAt: row.resolvedAt?.toISOString() ?? null,
    resolution: row.resolution,
    durationMs: Math.max(0, end.getTime() - row.startedAt.getTime()),
    causeCategory: row.causeCategory,
    causeMessage: row.causeMessage,
  };
}
