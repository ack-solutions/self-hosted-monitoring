import { BullModule } from '@nestjs/bullmq';
import { Module, type DynamicModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createDataSourceOptions } from '@shm/database';
import { createRedisClient } from '@shm/monitoring';
import { AuthModule } from './auth/auth.module.js';
import { SessionGuard } from './auth/session.guard.js';
import { HttpExceptionFilter } from './common/http-exception.filter.js';
import { OriginGuard } from './common/origin.guard.js';
import { REDIS_CLIENT, RedisLifecycle } from './common/redis.provider.js';
import type { AppConfig } from './config/app-config.js';
import { ConfigModule } from './config/config.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { HealthModule } from './health/health.module.js';
import { IncidentsModule } from './incidents/incidents.module.js';
import { MonitorsModule } from './monitors/monitors.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { SettingsModule } from './settings/settings.module.js';

@Module({})
export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    const redis = createRedisClient(config.redisUrl);
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot(config),
        TypeOrmModule.forRoot(createDataSourceOptions({ url: config.databaseUrl })),
        BullModule.forRoot({ connection: redis }),
        ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ttl: 60_000, limit: 300 }] }),
        AuthModule,
        ProfileModule,
        SettingsModule,
        MonitorsModule,
        IncidentsModule,
        DashboardModule,
        HealthModule,
      ],
      providers: [
        { provide: REDIS_CLIENT, useValue: redis },
        RedisLifecycle,
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_GUARD, useClass: OriginGuard },
        { provide: APP_GUARD, useExisting: SessionGuard },
      ],
    };
  }
}
