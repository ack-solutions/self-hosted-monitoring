import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CheckResultEntity } from '@shm/database';
import {
  calculateUptime,
  type CheckResult,
  type MonitorStats,
  type MonitorStatsBucket,
  type Paginated,
  type StatsRange,
} from '@shm/shared';
import type { Repository } from 'typeorm';
import type { ListChecksQueryDto } from './monitor.dto.js';
import { toCheckResult } from './monitor-mapper.js';

export const RANGE_CONFIG: Record<StatsRange, { durationMs: number; bucketSeconds: number }> = {
  '24h': { durationMs: 24 * 3_600_000, bucketSeconds: 15 * 60 },
  '7d': { durationMs: 7 * 24 * 3_600_000, bucketSeconds: 2 * 3_600 },
  '30d': { durationMs: 30 * 24 * 3_600_000, bucketSeconds: 6 * 3_600 },
};

interface BucketRow {
  bucket_start: Date;
  avg_ms: string | null;
  max_ms: number | null;
  up_checks: string;
  down_checks: string;
}

export function buildBuckets(
  rows: BucketRow[],
  fromMs: number,
  toMs: number,
  bucketSeconds: number,
): MonitorStatsBucket[] {
  const bucketMs = bucketSeconds * 1000;
  const byStart = new Map(rows.map((r) => [new Date(r.bucket_start).getTime(), r]));
  const buckets: MonitorStatsBucket[] = [];
  for (let start = fromMs; start < toMs; start += bucketMs) {
    const row = byStart.get(start);
    buckets.push({
      bucketStart: new Date(start).toISOString(),
      avgResponseTimeMs: row?.avg_ms != null ? Math.round(Number(row.avg_ms)) : null,
      maxResponseTimeMs: row?.max_ms ?? null,
      upChecks: row ? Number(row.up_checks) : 0,
      downChecks: row ? Number(row.down_checks) : 0,
    });
  }
  return buckets;
}

export function alignedRange(
  range: StatsRange,
  now: Date,
): { from: Date; to: Date; bucketSeconds: number } {
  const { durationMs, bucketSeconds } = RANGE_CONFIG[range];
  const bucketMs = bucketSeconds * 1000;
  const to = new Date(Math.ceil(now.getTime() / bucketMs) * bucketMs);
  const from = new Date(to.getTime() - durationMs);
  return { from, to, bucketSeconds };
}

@Injectable()
export class MonitorHistoryService {
  constructor(
    @InjectRepository(CheckResultEntity) private readonly checks: Repository<CheckResultEntity>,
  ) {}

  async listChecks(monitorId: string, query: ListChecksQueryDto): Promise<Paginated<CheckResult>> {
    const qb = this.checks.createQueryBuilder('c').where('c.monitorId = :monitorId', { monitorId });
    if (query.from) qb.andWhere('c.checkedAt >= :from', { from: query.from });
    if (query.to) qb.andWhere('c.checkedAt <= :to', { to: query.to });
    if (query.status) qb.andWhere('c.status = :status', { status: query.status });
    qb.orderBy('c.checkedAt', 'DESC')
      .addOrderBy('c.id', 'DESC')
      .skip((query.page - 1) * query.pageSize)
      .take(query.pageSize);
    const [rows, total] = await qb.getManyAndCount();
    return { items: rows.map(toCheckResult), total, page: query.page, pageSize: query.pageSize };
  }

  async stats(monitorId: string, range: StatsRange, now = new Date()): Promise<MonitorStats> {
    const { from, to, bucketSeconds } = alignedRange(range, now);
    const rows: BucketRow[] = await this.checks.query(
      `SELECT date_bin(make_interval(secs => $4), checked_at, $2::timestamptz) AS bucket_start,
              avg(response_time_ms) FILTER (WHERE status = 'up') AS avg_ms,
              max(response_time_ms) FILTER (WHERE status = 'up') AS max_ms,
              count(*) FILTER (WHERE status = 'up') AS up_checks,
              count(*) FILTER (WHERE status = 'down') AS down_checks
         FROM check_results
        WHERE monitor_id = $1 AND checked_at >= $2 AND checked_at < $3
        GROUP BY 1
        ORDER BY 1`,
      [monitorId, from, to, bucketSeconds],
    );
    const buckets = buildBuckets(rows, from.getTime(), to.getTime(), bucketSeconds);
    const upChecks = buckets.reduce((sum, b) => sum + b.upChecks, 0);
    const downChecks = buckets.reduce((sum, b) => sum + b.downChecks, 0);
    const weighted = buckets.reduce(
      (acc, b) =>
        b.avgResponseTimeMs === null
          ? acc
          : { sum: acc.sum + b.avgResponseTimeMs * b.upChecks, n: acc.n + b.upChecks },
      { sum: 0, n: 0 },
    );
    return {
      range,
      from: from.toISOString(),
      to: to.toISOString(),
      bucketSeconds,
      uptime: calculateUptime(upChecks, downChecks),
      avgResponseTimeMs: weighted.n === 0 ? null : Math.round(weighted.sum / weighted.n),
      buckets,
    };
  }
}
