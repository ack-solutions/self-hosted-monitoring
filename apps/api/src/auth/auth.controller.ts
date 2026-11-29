import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { SessionInfo } from '@shm/shared';
import type { CookieOptions, Request, Response } from 'express';
import { Public } from '../common/public.decorator.js';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { LoginDto } from './auth.dto.js';
import { AuthService } from './auth.service.js';
import type { AuthenticatedUser } from './auth.types.js';
import { CurrentUser } from './current-user.decorator.js';
import { SessionService } from './session.service.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in and receive a session cookie' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionInfo> {
    const { token, info } = await this.auth.login(dto.email, dto.password, {
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'],
    });
    response.cookie(this.config.session.cookieName, token, {
      ...this.cookieOptions(),
      maxAge: this.config.session.ttlMs,
    });
    return info;
  }

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Sign out and revoke the current session' })
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.sessions.revoke(user.sessionId);
    response.clearCookie(this.config.session.cookieName, this.cookieOptions());
  }

  @Get('session')
  @ApiOperation({ summary: 'Return the signed-in user and session expiry' })
  session(@CurrentUser() user: AuthenticatedUser): Promise<SessionInfo> {
    return this.auth.getSessionInfo(user.userId, user.sessionExpiresAt);
  }

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.session.cookieSecure,
      sameSite: 'strict',
      path: '/',
    };
  }
}
