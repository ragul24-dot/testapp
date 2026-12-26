export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  neighbourhood: string;
  hasCompletedOnboarding: boolean;
  createdAt: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  userId: string;
  expiresAt: string; // ISO-8601 UTC timestamp
}

export interface SignUpInput {
  fullName: string;
  email: string;
  neighbourhood: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface StoredAccountRecord {
  user: AuthUser;
  salt: string;
  passwordHash: string;
}
