import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AppSettings } from '@shm/shared';
import { UpdateSettingsDto } from './settings.dto.js';
import { SettingsService } from './settings.service.js';

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get default values used for new monitors' })
  get(): Promise<AppSettings> {
    return this.settings.get();
  }

  @Put()
  @ApiOperation({ summary: 'Update default values used for new monitors' })
  update(@Body() dto: UpdateSettingsDto): Promise<AppSettings> {
    return this.settings.update(dto);
  }
}
