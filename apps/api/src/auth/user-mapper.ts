import type { UserEntity } from '@shm/database';
import type { UserProfile } from '@shm/shared';

export function toUserProfile(user: UserEntity): UserProfile {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    themePreference: user.themePreference,
    createdAt: user.createdAt.toISOString(),
  };
}
