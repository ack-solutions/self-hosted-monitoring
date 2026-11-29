import { CheckResultEntity, IncidentEntity, MonitorEntity } from '@shm/database';
import { IsNull, type DataSource, type EntityManager } from 'typeorm';
import type { CheckOutcome } from './http-checker.js';

export type RecordResult =
  | { recorded: true; transition: 'none' | 'incident_opened' | 'incident_resolved' }
  | { recorded: false; reason: 'monitor_not_found' | 'monitor_paused' };

export class CheckRecorder {
  constructor(private readonly dataSource: DataSource) {}

  record(monitorId: string, outcome: CheckOutcome, checkedAt: Date): Promise<RecordResult> {
    return this.dataSource.transaction((manager) =>
      this.recordInTransaction(manager, monitorId, outcome, checkedAt),
    );
  }

  private async recordInTransaction(
    manager: EntityManager,
    monitorId: string,
    outcome: CheckOutcome,
    checkedAt: Date,
  ): Promise<RecordResult> {
    const monitor = await manager.findOne(MonitorEntity, {
      where: { id: monitorId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!monitor) return { recorded: false, reason: 'monitor_not_found' };
    if (!monitor.enabled) return { recorded: false, reason: 'monitor_paused' };

    await manager.insert(CheckResultEntity, {
      monitorId,
      checkedAt,
      status: outcome.status,
      statusCode: outcome.statusCode,
      responseTimeMs: outcome.responseTimeMs,
      errorCategory: outcome.errorCategory,
      errorMessage: outcome.errorMessage,
    });

    const statusChanged = monitor.status !== outcome.status;
    await manager.update(MonitorEntity, monitorId, {
      status: outcome.status,
      ...(statusChanged ? { statusChangedAt: checkedAt } : {}),
      lastCheckedAt: checkedAt,
      lastResponseTimeMs: outcome.responseTimeMs,
      lastStatusCode: outcome.statusCode,
      lastErrorCategory: outcome.errorCategory,
      lastErrorMessage: outcome.errorMessage,
    });

    const openIncident = await manager.findOne(IncidentEntity, {
      where: { monitorId, resolvedAt: IsNull() },
    });

    if (outcome.status === 'down' && !openIncident) {
      await manager.insert(IncidentEntity, {
        monitorId,
        startedAt: checkedAt,
        causeCategory: outcome.errorCategory,
        causeMessage: outcome.errorMessage,
      });
      return { recorded: true, transition: 'incident_opened' };
    }

    if (outcome.status === 'up' && openIncident) {
      await manager.update(IncidentEntity, openIncident.id, {
        resolvedAt: checkedAt < openIncident.startedAt ? openIncident.startedAt : checkedAt,
        resolution: 'recovered',
      });
      return { recorded: true, transition: 'incident_resolved' };
    }

    return { recorded: true, transition: 'none' };
  }
}
