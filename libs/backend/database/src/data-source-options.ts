import type { DataSourceOptions } from 'typeorm';
import { AppSettingsEntity } from './entities/app-settings.entity.js';
import { CheckResultEntity } from './entities/check-result.entity.js';
import { IncidentEntity } from './entities/incident.entity.js';
import { MonitorEntity } from './entities/monitor.entity.js';
import { SessionEntity } from './entities/session.entity.js';
import { UserEntity } from './entities/user.entity.js';
import { InitialSchema1795942800000 } from './migrations/1795942800000-initial-schema.js';

export const ENTITIES = [
  UserEntity,
  SessionEntity,
  MonitorEntity,
  CheckResultEntity,
  IncidentEntity,
  AppSettingsEntity,
];

export const MIGRATIONS = [InitialSchema1795942800000];

export interface DatabaseConnectionOptions {
  url: string;
  poolSize?: number;
  logQueries?: boolean;
}

export function createDataSourceOptions(options: DatabaseConnectionOptions): DataSourceOptions {
  return {
    type: 'postgres',
    url: options.url,
    entities: ENTITIES,
    migrations: MIGRATIONS,
    migrationsTableName: 'schema_migrations',
    synchronize: false,
    migrationsRun: false,
    logging: options.logQueries ? ['query', 'error'] : ['error'],
    extra: { max: options.poolSize ?? 10 },
  };
}
