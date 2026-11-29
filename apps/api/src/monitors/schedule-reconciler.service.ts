import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MonitorEntity } from '@shm/database';
import { MonitorScheduler } from '@shm/monitoring';
import type { Repository } from 'typeorm';

export const RECONCILE_INTERVAL_MS = 5 * 60_000;

@Injectable()
export class ScheduleReconciler implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(ScheduleReconciler.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    @InjectRepository(MonitorEntity) private readonly monitors: Repository<MonitorEntity>,
    private readonly scheduler: MonitorScheduler,
  ) {}

  onApplicationBootstrap(): void {
    void this.reconcile();
    this.timer = setInterval(() => void this.reconcile(), RECONCILE_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async reconcile(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const enabled = await this.monitors.find({
        where: { enabled: true },
        select: { id: true, intervalSeconds: true },
      });
      const result = await this.scheduler.reconcile(enabled);
      if (result.scheduled > 0 || result.removed > 0) {
        this.logger.log(
          `Schedules reconciled: ${result.scheduled} added or updated, ${result.removed} removed.`,
        );
      }
    } catch (error) {
      this.logger.error(`Schedule reconciliation failed: ${(error as Error).message}`);
    } finally {
      this.running = false;
    }
  }
}
