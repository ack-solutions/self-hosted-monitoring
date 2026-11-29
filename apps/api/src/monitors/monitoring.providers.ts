import { getQueueToken } from '@nestjs/bullmq';
import type { Provider } from '@nestjs/common';
import {
  MONITOR_CHECK_QUEUE,
  MonitorScheduler,
  OutboundPolicy,
  parseAllowedCidrs,
} from '@shm/monitoring';
import type { Queue } from 'bullmq';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';

export const monitoringProviders: Provider[] = [
  {
    provide: OutboundPolicy,
    inject: [APP_CONFIG],
    useFactory: (config: AppConfig) =>
      new OutboundPolicy(parseAllowedCidrs(config.outboundAllowedCidrs)),
  },
  {
    provide: MonitorScheduler,
    inject: [getQueueToken(MONITOR_CHECK_QUEUE)],
    useFactory: (queue: Queue) => new MonitorScheduler(queue),
  },
];
