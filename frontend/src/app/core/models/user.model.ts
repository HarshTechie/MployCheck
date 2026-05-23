export type Role = 'ADMIN' | 'USER';

export interface AuthUser {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  role: Role;
  avatarUrl?: string;
  lastLoginAt?: string;
}

export interface LoginRequest {
  userId: string;
  password: string;
  role: Role;
  remember: boolean;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface RegisterRequest {
  userId: string;
  email: string;
  password: string;
  fullName: string;
}
