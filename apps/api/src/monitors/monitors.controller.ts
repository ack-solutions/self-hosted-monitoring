import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { CheckResult, Monitor, MonitorStats, Paginated } from '@shm/shared';
import {
  CreateMonitorDto,
  ListChecksQueryDto,
  ListMonitorsQueryDto,
  StatsQueryDto,
  UpdateMonitorDto,
} from './monitor.dto.js';
import { MonitorHistoryService } from './monitor-history.service.js';
import { MonitorsService } from './monitors.service.js';

const uuid = new ParseUUIDPipe({ version: '4' });

@ApiTags('monitors')
@Controller('monitors')
export class MonitorsController {
  constructor(
    private readonly monitors: MonitorsService,
    private readonly history: MonitorHistoryService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List monitors with search, status filter and pagination' })
  list(@Query() query: ListMonitorsQueryDto): Promise<Paginated<Monitor>> {
    return this.monitors.list(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a monitor' })
  create(@Body() dto: CreateMonitorDto): Promise<Monitor> {
    return this.monitors.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a monitor' })
  get(@Param('id', uuid) id: string): Promise<Monitor> {
    return this.monitors.get(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a monitor' })
  update(@Param('id', uuid) id: string, @Body() dto: UpdateMonitorDto): Promise<Monitor> {
    return this.monitors.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a monitor with its history and incidents' })
  remove(@Param('id', uuid) id: string): Promise<void> {
    return this.monitors.remove(id);
  }

  @Post(':id/pause')
  @HttpCode(200)
  @ApiOperation({ summary: 'Pause checks for a monitor' })
  pause(@Param('id', uuid) id: string): Promise<Monitor> {
    return this.monitors.pause(id);
  }

  @Post(':id/resume')
  @HttpCode(200)
  @ApiOperation({ summary: 'Resume checks for a monitor' })
  resume(@Param('id', uuid) id: string): Promise<Monitor> {
    return this.monitors.resume(id);
  }

  @Get(':id/checks')
  @ApiOperation({ summary: 'List check results, newest first' })
  async checks(
    @Param('id', uuid) id: string,
    @Query() query: ListChecksQueryDto,
  ): Promise<Paginated<CheckResult>> {
    await this.monitors.findOrFail(id);
    return this.history.listChecks(id, query);
  }

  @Get(':id/stats')
  @ApiOperation({ summary: 'Uptime and response-time buckets for a time range' })
  async stats(@Param('id', uuid) id: string, @Query() query: StatsQueryDto): Promise<MonitorStats> {
    await this.monitors.findOrFail(id);
    return this.history.stats(id, query.range);
  }
}
