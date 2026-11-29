import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { IncidentEntity, MonitorEntity } from '@shm/database';
import { MonitorScheduler, OutboundPolicy, OutboundPolicyError } from '@shm/monitoring';
import type { Monitor, Paginated } from '@shm/shared';
import { DataSource, IsNull, type Repository } from 'typeorm';
import { escapeLike } from '../common/pagination.dto.js';
import type { CreateMonitorDto, ListMonitorsQueryDto, UpdateMonitorDto } from './monitor.dto.js';
import { toMonitor } from './monitor-mapper.js';

const SORT_COLUMNS = {
  name: 'monitor.name',
  status: 'monitor.status',
  createdAt: 'monitor.createdAt',
  lastCheckedAt: 'monitor.lastCheckedAt',
} as const;

@Injectable()
export class MonitorsService {
  private readonly logger = new Logger(MonitorsService.name);

  constructor(
    @InjectRepository(MonitorEntity) private readonly monitors: Repository<MonitorEntity>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly policy: OutboundPolicy,
    private readonly scheduler: MonitorScheduler,
  ) {}

  async list(query: ListMonitorsQueryDto): Promise<Paginated<Monitor>> {
    const qb = this.monitors.createQueryBuilder('monitor');
    if (query.search) {
      const pattern = `%${escapeLike(query.search)}%`;
      qb.andWhere('(monitor.name ILIKE :pattern OR monitor.url ILIKE :pattern)', { pattern });
    }
    if (query.status) qb.andWhere('monitor.status = :status', { status: query.status });
    const direction = query.order === 'desc' ? 'DESC' : 'ASC';
    qb.orderBy(SORT_COLUMNS[query.sort], direction, 'NULLS LAST')
      .addOrderBy('monitor.id', 'ASC')
      .skip((query.page - 1) * query.pageSize)
      .take(query.pageSize);
    const [rows, total] = await qb.getManyAndCount();
    return { items: rows.map(toMonitor), total, page: query.page, pageSize: query.pageSize };
  }

  async get(id: string): Promise<Monitor> {
    return toMonitor(await this.findOrFail(id));
  }

  async create(dto: CreateMonitorDto): Promise<Monitor> {
    await this.assertDestination(dto.url);
    const monitor = await this.monitors.save(
      this.monitors.create({
        name: dto.name,
        url: dto.url,
        method: dto.method,
        expectedStatus: dto.expectedStatus,
        intervalSeconds: dto.intervalSeconds,
        timeoutMs: dto.timeoutMs,
        description: dto.description ?? null,
        enabled: dto.enabled,
        status: dto.enabled ? 'pending' : 'paused',
        statusChangedAt: new Date(),
      }),
    );
    if (monitor.enabled) await this.trySchedule(monitor);
    return toMonitor(monitor);
  }

  async update(id: string, dto: UpdateMonitorDto): Promise<Monitor> {
    const monitor = await this.findOrFail(id);
    if (dto.url !== undefined && dto.url !== monitor.url) await this.assertDestination(dto.url);
    const intervalChanged =
      dto.intervalSeconds !== undefined && dto.intervalSeconds !== monitor.intervalSeconds;
    Object.assign(monitor, stripUndefined(dto));
    if (monitor.timeoutMs >= monitor.intervalSeconds * 1000) {
      throw new BadRequestException('The timeout must be shorter than the check interval.');
    }
    const saved = await this.monitors.save(monitor);
    if (saved.enabled && intervalChanged) await this.trySchedule(saved);
    return toMonitor(saved);
  }

  async pause(id: string): Promise<Monitor> {
    const monitor = await this.dataSource.transaction(async (manager) => {
      const current = await manager.findOne(MonitorEntity, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!current) throw new NotFoundException('Monitor not found.');
      if (!current.enabled) return current;
      const now = new Date();
      await manager.update(
        IncidentEntity,
        { monitorId: id, resolvedAt: IsNull() },
        { resolvedAt: now, resolution: 'monitor_paused' },
      );
      current.enabled = false;
      current.status = 'paused';
      current.statusChangedAt = now;
      return manager.save(current);
    });
    await this.tryUnschedule(id);
    return toMonitor(monitor);
  }

  async resume(id: string): Promise<Monitor> {
    const monitor = await this.dataSource.transaction(async (manager) => {
      const current = await manager.findOne(MonitorEntity, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!current) throw new NotFoundException('Monitor not found.');
      if (current.enabled) return current;
      current.enabled = true;
      current.status = 'pending';
      current.statusChangedAt = new Date();
      return manager.save(current);
    });
    await this.trySchedule(monitor);
    return toMonitor(monitor);
  }

  async remove(id: string): Promise<void> {
    const result = await this.monitors.delete({ id });
    if (!result.affected) throw new NotFoundException('Monitor not found.');
    await this.tryUnschedule(id);
  }

  async findOrFail(id: string): Promise<MonitorEntity> {
    const monitor = await this.monitors.findOne({ where: { id } });
    if (!monitor) throw new NotFoundException('Monitor not found.');
    return monitor;
  }

  private async assertDestination(url: string): Promise<void> {
    try {
      await this.policy.assertDestinationAllowed(url);
    } catch (error) {
      if (error instanceof OutboundPolicyError) throw new BadRequestException(error.message);
      throw error;
    }
  }

  private async trySchedule(monitor: MonitorEntity): Promise<void> {
    try {
      await this.scheduler.schedule(monitor);
    } catch (error) {
      this.logger.error(`Could not schedule monitor ${monitor.id}: ${(error as Error).message}`);
    }
  }

  private async tryUnschedule(id: string): Promise<void> {
    try {
      await this.scheduler.unschedule(id);
    } catch (error) {
      this.logger.error(`Could not unschedule monitor ${id}: ${(error as Error).message}`);
    }
  }
}

function stripUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}
