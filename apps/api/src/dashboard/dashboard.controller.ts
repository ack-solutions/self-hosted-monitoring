import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { DashboardSummary } from '@shm/shared';
import { DashboardService } from './dashboard.service.js';

@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Monitor counts, uptime, active incidents, activity and response-time trend',
  })
  summary(): Promise<DashboardSummary> {
    return this.dashboard.summary();
  }
}
