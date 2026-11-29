import { getQueueToken } from '@nestjs/bullmq';
import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { InjectDataSource } from '@nestjs/typeorm';
import { MONITOR_CHECK_QUEUE } from '@shm/monitoring';
import type { Queue } from 'bullmq';
import type { DataSource } from 'typeorm';
import { Public } from '../common/public.decorator.js';

const HEALTH_TIMEOUT_MS = 2_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

interface HealthStatus {
  status: 'ok';
  database: 'up';
  redis: 'up';
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @Inject(getQueueToken(MONITOR_CHECK_QUEUE)) private readonly queue: Queue,
  ) {}

  @Public()
  @SkipThrottle()
  @Get()
  @ApiOperation({ summary: 'Readiness check for the database and Redis' })
  async check(): Promise<HealthStatus> {
    const [database, redis] = await Promise.allSettled([
      withTimeout(this.dataSource.query('SELECT 1'), HEALTH_TIMEOUT_MS),
      withTimeout(this.queue.getJobSchedulersCount(), HEALTH_TIMEOUT_MS),
    ]);
    if (database.status === 'rejected' || redis.status === 'rejected') {
      throw new ServiceUnavailableException('A required service is unavailable.');
    }
    return { status: 'ok', database: 'up', redis: 'up' };
  }
}
