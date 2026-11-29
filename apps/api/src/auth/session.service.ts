import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { SessionEntity } from '@shm/database';
import { LessThan, Not, type Repository } from 'typeorm';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import type { AuthenticatedUser } from './auth.types.js';

const TOUCH_INTERVAL_MS = 60_000;

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(SessionEntity) private readonly sessions: Repository<SessionEntity>,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async create(userId: string, meta: { ipAddress?: string; userAgent?: string }) {
    const token = randomBytes(32).toString('base64url');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.config.session.ttlMs);
    const session = await this.sessions.save(
      this.sessions.create({
        userId,
        tokenHash: hashToken(token),
        lastUsedAt: now,
        expiresAt,
        ipAddress: meta.ipAddress?.slice(0, 45) ?? null,
        userAgent: meta.userAgent?.slice(0, 255) ?? null,
      }),
    );
    await this.sessions.delete({ userId, expiresAt: LessThan(now) });
    return { token, session };
  }

  async validate(token: string): Promise<AuthenticatedUser | null> {
    const session = await this.sessions.findOne({ where: { tokenHash: hashToken(token) } });
    if (!session) return null;
    const now = Date.now();
    const idleExpired = session.lastUsedAt.getTime() + this.config.session.idleTimeoutMs < now;
    if (session.expiresAt.getTime() <= now || idleExpired) {
      await this.sessions.delete({ id: session.id });
      return null;
    }
    if (now - session.lastUsedAt.getTime() > TOUCH_INTERVAL_MS) {
      await this.sessions.update({ id: session.id }, { lastUsedAt: new Date(now) });
    }
    return { userId: session.userId, sessionId: session.id, sessionExpiresAt: session.expiresAt };
  }

  async revoke(sessionId: string): Promise<void> {
    await this.sessions.delete({ id: sessionId });
  }

  async revokeOthers(userId: string, keepSessionId: string): Promise<void> {
    await this.sessions.delete({ userId, id: Not(keepSessionId) });
  }
}
