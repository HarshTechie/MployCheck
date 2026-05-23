import type { Role } from '../config/constants';

declare global {
  namespace Express {
    interface AuthenticatedUser {
      id: string;
      userId: string;
      role: Role;
    }

    interface Request {
      user?: AuthenticatedUser;
      requestId?: string;
    }
  }
}

export {};
