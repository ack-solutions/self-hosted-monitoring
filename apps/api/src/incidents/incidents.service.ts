import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IncidentEntity } from '@shm/database';
import type { Incident, Paginated } from '@shm/shared';
import type { Repository } from 'typeorm';
import type { ListIncidentsQueryDto } from './incidents.dto.js';
import { toIncident } from './incident-mapper.js';

@Injectable()
export class IncidentsService {
  constructor(
    @InjectRepository(IncidentEntity) private readonly incidents: Repository<IncidentEntity>,
  ) {}

  async list(query: ListIncidentsQueryDto): Promise<Paginated<Incident>> {
    const qb = this.incidents
      .createQueryBuilder('incident')
      .innerJoin('incident.monitor', 'monitor')
      .addSelect('monitor.name');
    if (query.status === 'open') qb.andWhere('incident.resolvedAt IS NULL');
    if (query.status === 'resolved') qb.andWhere('incident.resolvedAt IS NOT NULL');
    if (query.monitorId)
      qb.andWhere('incident.monitorId = :monitorId', { monitorId: query.monitorId });
    qb.orderBy('incident.startedAt', 'DESC')
      .addOrderBy('incident.id', 'ASC')
      .skip((query.page - 1) * query.pageSize)
      .take(query.pageSize);
    const [rows, total] = await qb.getManyAndCount();
    const now = new Date();
    return {
      items: rows.map((row) => toIncident(row, now)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }
}
