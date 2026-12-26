export type UserRole = 'member' | 'admin';
export type AccountStatus = 'active' | 'suspended';

export interface UserPrivacyPreferences {
  shareEmailWithMatches: boolean;
  sharePhoneWithMatches: boolean;
  showDisplayNamePublicly: boolean;
  nearbyAlertsEnabled: boolean;
}

export const DEFAULT_USER_PRIVACY: UserPrivacyPreferences = {
  shareEmailWithMatches: false,
  sharePhoneWithMatches: false,
  showDisplayNamePublicly: true,
  nearbyAlertsEnabled: true,
};

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  neighbourhood: string;
  role: UserRole;
  accountStatus: AccountStatus;
  profileImageUri?: string;
  isVerified: boolean;
  privacyPreferences: UserPrivacyPreferences;
  hasCompletedOnboarding: boolean;
  createdAt: string;
}

export interface UpdateProfileInput {
  fullName?: string;
  neighbourhood?: string;
  profileImageUri?: string | null;
  privacyPreferences?: UserPrivacyPreferences;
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
