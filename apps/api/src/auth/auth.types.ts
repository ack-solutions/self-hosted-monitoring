import type { Request } from 'express';

export interface AuthenticatedUser {
  userId: string;
  sessionId: string;
  sessionExpiresAt: Date;
}

export interface AuthenticatedRequest extends Request {
  auth?: AuthenticatedUser;
}
