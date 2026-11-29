import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CHECK_STATUSES,
  HTTP_METHODS,
  MONITOR_LIMITS,
  MONITOR_STATUSES,
  STATS_RANGES,
  type CheckStatus,
  type HttpMethod,
  type MonitorStatus,
  type StatsRange,
} from '@shm/shared';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from '../common/pagination.dto.js';
import { TimeoutBelowInterval } from './timeout-below-interval.validator.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const emptyToNull = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

export class CreateMonitorDto {
  @ApiProperty({ maxLength: MONITOR_LIMITS.nameMaxLength })
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Enter a monitor name.' })
  @MaxLength(MONITOR_LIMITS.nameMaxLength)
  name: string;

  @ApiProperty({ example: 'https://example.com/health', maxLength: MONITOR_LIMITS.urlMaxLength })
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Enter the URL to check.' })
  @MaxLength(MONITOR_LIMITS.urlMaxLength)
  url: string;

  @ApiProperty({ enum: HTTP_METHODS })
  @IsIn(HTTP_METHODS)
  method: HttpMethod;

  @ApiProperty({
    minimum: MONITOR_LIMITS.expectedStatusMin,
    maximum: MONITOR_LIMITS.expectedStatusMax,
  })
  @IsInt()
  @Min(MONITOR_LIMITS.expectedStatusMin)
  @Max(MONITOR_LIMITS.expectedStatusMax)
  expectedStatus: number;

  @ApiProperty({
    minimum: MONITOR_LIMITS.intervalMinSeconds,
    maximum: MONITOR_LIMITS.intervalMaxSeconds,
  })
  @IsInt()
  @Min(MONITOR_LIMITS.intervalMinSeconds)
  @Max(MONITOR_LIMITS.intervalMaxSeconds)
  intervalSeconds: number;

  @ApiProperty({ minimum: MONITOR_LIMITS.timeoutMinMs, maximum: MONITOR_LIMITS.timeoutMaxMs })
  @IsInt()
  @Min(MONITOR_LIMITS.timeoutMinMs)
  @Max(MONITOR_LIMITS.timeoutMaxMs)
  @TimeoutBelowInterval('intervalSeconds')
  timeoutMs: number;

  @ApiPropertyOptional({ maxLength: MONITOR_LIMITS.descriptionMaxLength, nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(MONITOR_LIMITS.descriptionMaxLength)
  description?: string | null;

  @ApiProperty({ description: 'Set to false to create the monitor in the paused state.' })
  @IsBoolean()
  enabled: boolean;
}

export class UpdateMonitorDto {
  @ApiPropertyOptional({ maxLength: MONITOR_LIMITS.nameMaxLength })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Enter a monitor name.' })
  @MaxLength(MONITOR_LIMITS.nameMaxLength)
  name?: string;

  @ApiPropertyOptional({ maxLength: MONITOR_LIMITS.urlMaxLength })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Enter the URL to check.' })
  @MaxLength(MONITOR_LIMITS.urlMaxLength)
  url?: string;

  @ApiPropertyOptional({ enum: HTTP_METHODS })
  @IsOptional()
  @IsIn(HTTP_METHODS)
  method?: HttpMethod;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(MONITOR_LIMITS.expectedStatusMin)
  @Max(MONITOR_LIMITS.expectedStatusMax)
  expectedStatus?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(MONITOR_LIMITS.intervalMinSeconds)
  @Max(MONITOR_LIMITS.intervalMaxSeconds)
  intervalSeconds?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(MONITOR_LIMITS.timeoutMinMs)
  @Max(MONITOR_LIMITS.timeoutMaxMs)
  timeoutMs?: number;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(MONITOR_LIMITS.descriptionMaxLength)
  description?: string | null;
}

export const MONITOR_SORT_FIELDS = ['name', 'status', 'createdAt', 'lastCheckedAt'] as const;
export type MonitorSortField = (typeof MONITOR_SORT_FIELDS)[number];

export class ListMonitorsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Matches name or URL (case-insensitive).' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: MONITOR_STATUSES })
  @IsOptional()
  @IsIn(MONITOR_STATUSES)
  status?: MonitorStatus;

  @ApiPropertyOptional({ enum: MONITOR_SORT_FIELDS, default: 'name' })
  @IsOptional()
  @IsIn(MONITOR_SORT_FIELDS)
  sort: MonitorSortField = 'name';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order: 'asc' | 'desc' = 'asc';
}

const toDate = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value !== '' ? new Date(value) : value;

export class ListChecksQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @Transform(toDate)
  @IsDate({ message: 'The start date is not valid.' })
  from?: Date;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @Transform(toDate)
  @IsDate({ message: 'The end date is not valid.' })
  to?: Date;

  @ApiPropertyOptional({ enum: CHECK_STATUSES })
  @IsOptional()
  @IsIn(CHECK_STATUSES)
  status?: CheckStatus;
}

export class StatsQueryDto {
  @ApiPropertyOptional({ enum: STATS_RANGES, default: '24h' })
  @IsOptional()
  @IsIn(STATS_RANGES)
  range: StatsRange = '24h';
}
