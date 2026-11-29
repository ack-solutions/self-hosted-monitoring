import { BullModule } from '@nestjs/bullmq';
import { Inject, Module, type DynamicModule, type OnApplicationShutdown } from '@nestjs/common';
import { TypeOrmModule, getDataSourceToken } from '@nestjs/typeorm';
import { createDataSourceOptions, MonitorEntity } from '@shm/database';
import {
  CheckRecorder,
  HttpChecker,
  MONITOR_CHECK_QUEUE,
  OutboundPolicy,
  createRedisClient,
} from '@shm/monitoring';
import type { Redis } from 'ioredis';
import type { DataSource } from 'typeorm';
import { CheckProcessor } from './check.processor.js';
import { WORKER_CONFIG, type WorkerConfig } from './worker-config.js';

const REDIS_CLIENT = Symbol('REDIS_CLIENT');

@Module({})
export class WorkerModule implements OnApplicationShutdown {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  static forRoot(config: WorkerConfig): DynamicModule {
    const redis = createRedisClient(config.redisUrl);
    return {
      module: WorkerModule,
      imports: [
        TypeOrmModule.forRoot(
          createDataSourceOptions({ url: config.databaseUrl, poolSize: config.concurrency + 2 }),
        ),
        TypeOrmModule.forFeature([MonitorEntity]),
        BullModule.forRoot({ connection: redis }),
        BullModule.registerQueue({ name: MONITOR_CHECK_QUEUE }),
      ],
      providers: [
        { provide: WORKER_CONFIG, useValue: config },
        { provide: REDIS_CLIENT, useValue: redis },
        {
          provide: HttpChecker,
          useFactory: () => new HttpChecker(new OutboundPolicy(config.outboundAllowedCidrs)),
        },
        {
          provide: CheckRecorder,
          inject: [getDataSourceToken()],
          useFactory: (dataSource: DataSource) => new CheckRecorder(dataSource),
        },
        CheckProcessor,
      ],
    };
  }

  async onApplicationShutdown(): Promise<void> {
    await this.redis.quit().catch(() => this.redis.disconnect());
  }
}
