import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CheckResultEntity, IncidentEntity, MonitorEntity } from '@shm/database';
import { MONITOR_CHECK_QUEUE, MonitorScheduler } from '@shm/monitoring';
import { MonitorHistoryService } from './monitor-history.service.js';
import { monitoringProviders } from './monitoring.providers.js';
import { MonitorsController } from './monitors.controller.js';
import { MonitorsService } from './monitors.service.js';
import { ScheduleReconciler } from './schedule-reconciler.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([MonitorEntity, CheckResultEntity, IncidentEntity]),
    BullModule.registerQueue({ name: MONITOR_CHECK_QUEUE }),
  ],
  controllers: [MonitorsController],
  providers: [MonitorsService, MonitorHistoryService, ScheduleReconciler, ...monitoringProviders],
  exports: [MonitorScheduler],
})
export class MonitorsModule {}
