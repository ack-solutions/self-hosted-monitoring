import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { APP_SETTINGS_ID, AppSettingsEntity } from '@shm/database';
import { MONITOR_DEFAULTS, type AppSettings } from '@shm/shared';
import type { Repository } from 'typeorm';
import type { UpdateSettingsDto } from './settings.dto.js';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(AppSettingsEntity) private readonly settings: Repository<AppSettingsEntity>,
  ) {}

  async get(): Promise<AppSettings> {
    return toDto(await this.load());
  }

  async update(dto: UpdateSettingsDto): Promise<AppSettings> {
    await this.settings.upsert({ id: APP_SETTINGS_ID, ...dto }, ['id']);
    return toDto(await this.load());
  }

  private async load(): Promise<AppSettingsEntity> {
    const row = await this.settings.findOne({ where: { id: APP_SETTINGS_ID } });
    if (row) return row;
    return this.settings.save({
      id: APP_SETTINGS_ID,
      defaultIntervalSeconds: MONITOR_DEFAULTS.intervalSeconds,
      defaultTimeoutMs: MONITOR_DEFAULTS.timeoutMs,
      defaultExpectedStatus: MONITOR_DEFAULTS.expectedStatus,
    });
  }
}

function toDto(row: AppSettingsEntity): AppSettings {
  return {
    defaultIntervalSeconds: row.defaultIntervalSeconds,
    defaultTimeoutMs: row.defaultTimeoutMs,
    defaultExpectedStatus: row.defaultExpectedStatus,
    updatedAt: row.updatedAt.toISOString(),
  };
}
