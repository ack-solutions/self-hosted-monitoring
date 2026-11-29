import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Incident, Paginated } from '@shm/shared';
import { ListIncidentsQueryDto } from './incidents.dto.js';
import { IncidentsService } from './incidents.service.js';

@ApiTags('incidents')
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidents: IncidentsService) {}

  @Get()
  @ApiOperation({ summary: 'List incidents, newest first' })
  list(@Query() query: ListIncidentsQueryDto): Promise<Paginated<Incident>> {
    return this.incidents.list(query);
  }
}
