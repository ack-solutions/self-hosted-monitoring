import type { Queue } from 'bullmq';

export const MONITOR_CHECK_QUEUE = 'monitor-checks';
export const MONITOR_CHECK_JOB = 'check';

export interface MonitorCheckJobData {
  monitorId: string;
}

export function schedulerIdFor(monitorId: string): string {
  return `monitor:${monitorId}`;
}

export class MonitorScheduler {
  constructor(private readonly queue: Queue<MonitorCheckJobData>) {}

  async schedule(monitor: { id: string; intervalSeconds: number }): Promise<void> {
    await this.queue.upsertJobScheduler(
      schedulerIdFor(monitor.id),
      { every: monitor.intervalSeconds * 1000 },
      {
        name: MONITOR_CHECK_JOB,
        data: { monitorId: monitor.id },
        opts: {
          attempts: 1,
          removeOnComplete: { count: 1000 },
          removeOnFail: { count: 1000 },
        },
      },
    );
  }

  async unschedule(monitorId: string): Promise<void> {
    await this.queue.removeJobScheduler(schedulerIdFor(monitorId));
  }

  async reconcile(enabledMonitors: { id: string; intervalSeconds: number }[]): Promise<{
    scheduled: number;
    removed: number;
  }> {
    const wanted = new Set(enabledMonitors.map((m) => schedulerIdFor(m.id)));
    const existing = await this.queue.getJobSchedulers(0, -1);
    let removed = 0;
    for (const scheduler of existing) {
      if (scheduler.key && !wanted.has(scheduler.key)) {
        await this.queue.removeJobScheduler(scheduler.key);
        removed++;
      }
    }
    const existingByKey = new Map(existing.map((s) => [s.key, s]));
    let scheduled = 0;
    for (const monitor of enabledMonitors) {
      const current = existingByKey.get(schedulerIdFor(monitor.id));
      if (!current || current.every !== monitor.intervalSeconds * 1000) {
        await this.schedule(monitor);
        scheduled++;
      }
    }
    return { scheduled, removed };
  }
}
