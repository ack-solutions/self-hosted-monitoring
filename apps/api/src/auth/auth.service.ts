import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserEntity } from '@shm/database';
import type { SessionInfo } from '@shm/shared';
import type { Repository } from 'typeorm';
import { getDummyHash, verifyPassword } from './password.js';
import { SessionService } from './session.service.js';
import { toUserProfile } from './user-mapper.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    private readonly sessions: SessionService,
  ) {}

  async login(
    email: string,
    password: string,
    meta: { ipAddress?: string; userAgent?: string },
  ): Promise<{ token: string; info: SessionInfo }> {
    const user = await this.users.findOne({
      where: { email: email.trim().toLowerCase() },
      select: {
        id: true,
        email: true,
        name: true,
        themePreference: true,
        createdAt: true,
        passwordHash: true,
      },
    });
    const valid = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));
    if (!user || !valid) {
      throw new UnauthorizedException('The email or password is incorrect.');
    }
    const { token, session } = await this.sessions.create(user.id, meta);
    return {
      token,
      info: { user: toUserProfile(user), expiresAt: session.expiresAt.toISOString() },
    };
  }

  async getSessionInfo(userId: string, expiresAt: Date): Promise<SessionInfo> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found.');
    return { user: toUserProfile(user), expiresAt: expiresAt.toISOString() };
  }
}
