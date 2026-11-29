import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PASSWORD_RULES, THEME_PREFERENCES, type ThemePreference } from '@shm/shared';
import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateProfileDto {
  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Enter your name.' })
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsEmail({}, { message: 'Enter a valid email address.' })
  @MaxLength(254)
  email?: string;

  @ApiPropertyOptional({ enum: THEME_PREFERENCES })
  @IsOptional()
  @IsIn(THEME_PREFERENCES)
  themePreference?: ThemePreference;
}

export class ChangePasswordDto {
  @ApiProperty({ format: 'password' })
  @IsString()
  @MinLength(1, { message: 'Enter your current password.' })
  @MaxLength(PASSWORD_RULES.maxLength)
  currentPassword: string;

  @ApiProperty({ format: 'password', minLength: PASSWORD_RULES.minLength })
  @IsString()
  @MinLength(PASSWORD_RULES.minLength, {
    message: `The new password must have at least ${PASSWORD_RULES.minLength} characters.`,
  })
  @MaxLength(PASSWORD_RULES.maxLength)
  newPassword: string;
}
