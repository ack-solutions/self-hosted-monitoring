import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserEntity } from '@shm/database';
import type { UserProfile } from '@shm/shared';
import { QueryFailedError, type Repository } from 'typeorm';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { SessionService } from '../auth/session.service.js';
import { toUserProfile } from '../auth/user-mapper.js';
import type { ChangePasswordDto, UpdateProfileDto } from './profile.dto.js';

const UNIQUE_VIOLATION = '23505';

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    private readonly sessions: SessionService,
  ) {}

  async get(userId: string): Promise<UserProfile> {
    return toUserProfile(await this.findUser(userId));
  }

  async update(userId: string, dto: UpdateProfileDto): Promise<UserProfile> {
    const user = await this.findUser(userId);
    if (dto.name !== undefined) user.name = dto.name;
    if (dto.email !== undefined) user.email = dto.email.toLowerCase();
    if (dto.themePreference !== undefined) user.themePreference = dto.themePreference;
    try {
      return toUserProfile(await this.users.save(user));
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
      ) {
        throw new ConflictException('This email address is already in use.');
      }
      throw error;
    }
  }

  async changePassword(userId: string, sessionId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.users.findOne({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });
    if (!user) throw new NotFoundException('User not found.');
    if (!(await verifyPassword(dto.currentPassword, user.passwordHash))) {
      throw new BadRequestException('The current password is incorrect.');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'The new password must be different from the current password.',
      );
    }
    await this.users.update(
      { id: userId },
      { passwordHash: await hashPassword(dto.newPassword), passwordChangedAt: new Date() },
    );
    await this.sessions.revokeOthers(userId, sessionId);
  }

  private async findUser(userId: string): Promise<UserEntity> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found.');
    return user;
  }
}
