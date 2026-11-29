import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { MONITOR_CHECK_QUEUE } from '@shm/monitoring';
import { HealthController } from './health.controller.js';

@Module({
  imports: [BullModule.registerQueue({ name: MONITOR_CHECK_QUEUE })],
  controllers: [HealthController],
})
export class HealthModule {}
