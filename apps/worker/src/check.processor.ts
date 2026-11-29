import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MonitorEntity } from '@shm/database';
import {
  CheckRecorder,
  HttpChecker,
  MONITOR_CHECK_QUEUE,
  type MonitorCheckJobData,
  type RecordResult,
} from '@shm/monitoring';
import type { Job } from 'bullmq';
import type { Repository } from 'typeorm';
import { WORKER_CONFIG, type WorkerConfig } from './worker-config.js';

export type CheckJobResult = RecordResult;

@Processor(MONITOR_CHECK_QUEUE)
export class CheckProcessor extends WorkerHost implements OnModuleInit {
  private readonly logger = new Logger(CheckProcessor.name);

  constructor(
    @InjectRepository(MonitorEntity) private readonly monitors: Repository<MonitorEntity>,
    private readonly checker: HttpChecker,
    private readonly recorder: CheckRecorder,
    @Inject(WORKER_CONFIG) private readonly config: WorkerConfig,
  ) {
    super();
  }

  onModuleInit(): void {
    this.worker.concurrency = this.config.concurrency;
  }

  async process(job: Job<MonitorCheckJobData>): Promise<CheckJobResult> {
    const { monitorId } = job.data;
    const monitor = await this.monitors.findOne({ where: { id: monitorId } });
    if (!monitor) return { recorded: false, reason: 'monitor_not_found' };
    if (!monitor.enabled) return { recorded: false, reason: 'monitor_paused' };

    const checkedAt = new Date();
    const outcome = await this.checker.check({
      url: monitor.url,
      method: monitor.method,
      expectedStatus: monitor.expectedStatus,
      timeoutMs: monitor.timeoutMs,
    });
    const result = await this.recorder.record(monitorId, outcome, checkedAt);
    if (result.recorded && result.transition !== 'none') {
      this.logger.log(`Monitor ${monitorId}: ${result.transition.replace('_', ' ')}`);
    }
    return result;
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<MonitorCheckJobData> | undefined, error: Error): void {
    this.logger.error(`Check job ${job?.id ?? 'unknown'} failed: ${error.message}`);
  }
}
