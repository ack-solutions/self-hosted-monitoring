import { ApiProperty } from '@nestjs/swagger';
import { MONITOR_LIMITS } from '@shm/shared';
import { IsInt, Max, Min } from 'class-validator';
import { TimeoutBelowInterval } from '../monitors/timeout-below-interval.validator.js';

export class UpdateSettingsDto {
  @ApiProperty({
    minimum: MONITOR_LIMITS.intervalMinSeconds,
    maximum: MONITOR_LIMITS.intervalMaxSeconds,
  })
  @IsInt()
  @Min(MONITOR_LIMITS.intervalMinSeconds)
  @Max(MONITOR_LIMITS.intervalMaxSeconds)
  defaultIntervalSeconds: number;

  @ApiProperty({ minimum: MONITOR_LIMITS.timeoutMinMs, maximum: MONITOR_LIMITS.timeoutMaxMs })
  @IsInt()
  @Min(MONITOR_LIMITS.timeoutMinMs)
  @Max(MONITOR_LIMITS.timeoutMaxMs)
  @TimeoutBelowInterval('defaultIntervalSeconds')
  defaultTimeoutMs: number;

  @ApiProperty({
    minimum: MONITOR_LIMITS.expectedStatusMin,
    maximum: MONITOR_LIMITS.expectedStatusMax,
  })
  @IsInt()
  @Min(MONITOR_LIMITS.expectedStatusMin)
  @Max(MONITOR_LIMITS.expectedStatusMax)
  defaultExpectedStatus: number;
}
