import type { ErrorCategory, IncidentResolution } from '@shm/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { MonitorEntity } from './monitor.entity.js';

@Entity({ name: 'incidents' })
export class IncidentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('idx_incidents_monitor_id')
  @Column({ name: 'monitor_id', type: 'uuid' })
  monitorId: string;

  @ManyToOne(() => MonitorEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'monitor_id' })
  monitor?: MonitorEntity;

  @Index('idx_incidents_started_at')
  @Column({ name: 'started_at', type: 'timestamptz' })
  startedAt: Date;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt: Date | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  resolution: IncidentResolution | null;

  @Column({ name: 'cause_category', type: 'varchar', length: 30, nullable: true })
  causeCategory: ErrorCategory | null;

  @Column({ name: 'cause_message', type: 'varchar', length: 500, nullable: true })
  causeMessage: string | null;
}
