import {
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { IS_PUBLIC } from '../common/public.decorator.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { SessionService } from './session.service.js';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token: unknown = request.cookies?.[this.config.session.cookieName];
    if (typeof token !== 'string' || token.length === 0) {
      throw new UnauthorizedException('Please sign in to continue.');
    }
    const auth = await this.sessions.validate(token);
    if (!auth) throw new UnauthorizedException('Your session has expired. Please sign in again.');
    request.auth = auth;
    return true;
  }
}
