import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

export const APP_SETTINGS_ID = 1;

@Entity({ name: 'app_settings' })
export class AppSettingsEntity {
  @PrimaryColumn({ type: 'smallint', default: APP_SETTINGS_ID })
  id: number;

  @Column({ name: 'default_interval_seconds', type: 'integer' })
  defaultIntervalSeconds: number;

  @Column({ name: 'default_timeout_ms', type: 'integer' })
  defaultTimeoutMs: number;

  @Column({ name: 'default_expected_status', type: 'smallint' })
  defaultExpectedStatus: number;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
