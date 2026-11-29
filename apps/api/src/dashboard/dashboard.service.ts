import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { IncidentEntity } from '@shm/database';
import {
  MONITOR_STATUSES,
  calculateUptime,
  type ActivityEvent,
  type DashboardSummary,
  type MonitorStatus,
} from '@shm/shared';
import { DataSource, IsNull } from 'typeorm';
import { toIncident } from '../incidents/incident-mapper.js';
import { alignedRange, buildBuckets } from '../monitors/monitor-history.service.js';

const TREND_BUCKET_SECONDS = 3_600;
const ACTIVE_INCIDENT_LIMIT = 20;
const ACTIVITY_LIMIT = 10;

@Injectable()
export class DashboardService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async summary(now = new Date()): Promise<DashboardSummary> {
    const [counts, uptime24h, activeIncidents, recentActivity, responseTimeTrend] =
      await Promise.all([
        this.counts(),
        this.uptime(now),
        this.activeIncidents(now),
        this.recentActivity(),
        this.trend(now),
      ]);
    return {
      generatedAt: now.toISOString(),
      counts,
      uptime24h,
      activeIncidents,
      recentActivity,
      responseTimeTrend,
    };
  }

  private async counts(): Promise<DashboardSummary['counts']> {
    const rows: { status: MonitorStatus; count: string }[] = await this.dataSource.query(
      'SELECT status, count(*) AS count FROM monitors GROUP BY status',
    );
    const counts = Object.fromEntries(MONITOR_STATUSES.map((s) => [s, 0])) as Record<
      MonitorStatus,
      number
    >;
    let total = 0;
    for (const row of rows) {
      counts[row.status] = Number(row.count);
      total += Number(row.count);
    }
    return { ...counts, total };
  }

  private async uptime(now: Date) {
    const [row]: { up: string; down: string }[] = await this.dataSource.query(
      `SELECT count(*) FILTER (WHERE status = 'up') AS up, count(*) FILTER (WHERE status = 'down') AS down
         FROM check_results WHERE checked_at >= $1`,
      [new Date(now.getTime() - 24 * 3_600_000)],
    );
    return calculateUptime(Number(row?.up ?? 0), Number(row?.down ?? 0));
  }

  private async activeIncidents(now: Date) {
    const rows = await this.dataSource.getRepository(IncidentEntity).find({
      where: { resolvedAt: IsNull() },
      relations: { monitor: true },
      order: { startedAt: 'DESC' },
      take: ACTIVE_INCIDENT_LIMIT,
    });
    return rows.map((row) => toIncident(row, now));
  }

  private async recentActivity(): Promise<ActivityEvent[]> {
    const rows: {
      type: ActivityEvent['type'];
      at: Date;
      incident_id: string;
      monitor_id: string;
      monitor_name: string;
      resolution: ActivityEvent['resolution'];
      cause_category: ActivityEvent['causeCategory'];
    }[] = await this.dataSource.query(
      `SELECT * FROM (
         (SELECT 'incident_opened' AS type, i.started_at AS at, i.id AS incident_id, m.id AS monitor_id,
                 m.name AS monitor_name, NULL AS resolution, i.cause_category
            FROM incidents i JOIN monitors m ON m.id = i.monitor_id
           ORDER BY i.started_at DESC LIMIT $1)
         UNION ALL
         (SELECT 'incident_resolved', i.resolved_at, i.id, m.id, m.name, i.resolution, i.cause_category
            FROM incidents i JOIN monitors m ON m.id = i.monitor_id
           WHERE i.resolved_at IS NOT NULL
           ORDER BY i.resolved_at DESC LIMIT $1)
       ) events
       ORDER BY at DESC
       LIMIT $1`,
      [ACTIVITY_LIMIT],
    );
    return rows.map((r) => ({
      type: r.type,
      at: new Date(r.at).toISOString(),
      incidentId: r.incident_id,
      monitorId: r.monitor_id,
      monitorName: r.monitor_name,
      resolution: r.resolution,
      causeCategory: r.cause_category,
    }));
  }

  private async trend(now: Date): Promise<DashboardSummary['responseTimeTrend']> {
    const { from, to } = alignedRange('24h', now);
    const alignedFrom = new Date(Math.floor(from.getTime() / 3_600_000) * 3_600_000);
    const alignedTo = new Date(Math.ceil(to.getTime() / 3_600_000) * 3_600_000);
    const rows = await this.dataSource.query(
      `SELECT date_bin(make_interval(secs => $3), checked_at, $1::timestamptz) AS bucket_start,
              avg(response_time_ms) FILTER (WHERE status = 'up') AS avg_ms,
              max(response_time_ms) FILTER (WHERE status = 'up') AS max_ms,
              count(*) FILTER (WHERE status = 'up') AS up_checks,
              count(*) FILTER (WHERE status = 'down') AS down_checks
         FROM check_results
        WHERE checked_at >= $1 AND checked_at < $2
        GROUP BY 1 ORDER BY 1`,
      [alignedFrom, alignedTo, TREND_BUCKET_SECONDS],
    );
    const buckets = buildBuckets(
      rows,
      alignedFrom.getTime(),
      alignedTo.getTime(),
      TREND_BUCKET_SECONDS,
    );
    return {
      bucketSeconds: TREND_BUCKET_SECONDS,
      buckets: buckets.map((b) => ({
        bucketStart: b.bucketStart,
        avgResponseTimeMs: b.avgResponseTimeMs,
        upChecks: b.upChecks,
        downChecks: b.downChecks,
      })),
    };
  }
}
