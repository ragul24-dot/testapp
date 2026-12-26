import * as Crypto from 'expo-crypto';
import {
  loadOnboardingCompleted,
  saveOnboardingCompleted,
} from '../onboarding/onboardingStorage';
import {
  deleteSecureItem,
  getSecureItem,
  setSecureItem,
} from './secureStorage';
import {
  AuthSession,
  AuthUser,
  DEFAULT_USER_PRIVACY,
  LoginInput,
  SignUpInput,
  StoredAccountRecord,
  UpdateProfileInput,
} from './types';

const SESSION_KEY = 'findora_auth_session_v1';
const ACCOUNTS_KEY = 'findora_auth_accounts_v1';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export class AuthServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthServiceError';
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateToken(prefix: string): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(24);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(
    ''
  );
  return `${prefix}_${hex}`;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${password}`
  );
}

async function readAccounts(): Promise<StoredAccountRecord[]> {
  const raw = await getSecureItem(ACCOUNTS_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as StoredAccountRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAccounts(accounts: StoredAccountRecord[]): Promise<void> {
  await setSecureItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

async function createSession(userId: string): Promise<AuthSession> {
  const [accessToken, refreshToken] = await Promise.all([
    generateToken('fin_acc'),
    generateToken('fin_ref'),
  ]);

  const session: AuthSession = {
    accessToken,
    refreshToken,
    userId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  };

  await setSecureItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

function resolveRoleForEmail(email: string, existingRole?: AuthUser['role']): AuthUser['role'] {
  if (existingRole) {
    return existingRole;
  }
  return email.trim().toLowerCase().endsWith('@findora.admin')
    ? 'admin'
    : 'member';
}

function hydrateUserDefaults(rawUser: AuthUser, onboardingDone: boolean): AuthUser {
  return {
    ...rawUser,
    role: resolveRoleForEmail(rawUser.email, rawUser.role),
    accountStatus: rawUser.accountStatus ?? 'active',
    isVerified: rawUser.isVerified ?? true,
    privacyPreferences: rawUser.privacyPreferences ?? DEFAULT_USER_PRIVACY,
    hasCompletedOnboarding: onboardingDone,
  };
}

export const authService = {
  async signUp(
    input: SignUpInput
  ): Promise<{ user: AuthUser; session: AuthSession }> {
    await delay(450);

    const normalizedEmail = input.email.trim().toLowerCase();
    const accounts = await readAccounts();

    const duplicate = accounts.find(
      (record) => record.user.email.toLowerCase() === normalizedEmail
    );
    if (duplicate) {
      throw new AuthServiceError(
        'An account with this email already exists. Please log in instead.'
      );
    }

    const saltBytes = await Crypto.getRandomBytesAsync(16);
    const salt = Array.from(saltBytes, (b) =>
      b.toString(16).padStart(2, '0')
    ).join('');
    const passwordHash = await hashPassword(input.password, salt);

    const user: AuthUser = {
      id: `usr_${Date.now()}`,
      fullName: input.fullName.trim(),
      email: normalizedEmail,
      neighbourhood: input.neighbourhood.trim(),
      role: resolveRoleForEmail(normalizedEmail),
      accountStatus: 'active',
      isVerified: true,
      privacyPreferences: DEFAULT_USER_PRIVACY,
      hasCompletedOnboarding: false,
      createdAt: new Date().toISOString(),
    };

    accounts.push({ user, salt, passwordHash });
    await writeAccounts(accounts);
    await saveOnboardingCompleted(user.id, false);

    const session = await createSession(user.id);
    return { user, session };
  },

  async login(
    input: LoginInput
  ): Promise<{ user: AuthUser; session: AuthSession }> {
    await delay(450);

    const normalizedEmail = input.email.trim().toLowerCase();
    const accounts = await readAccounts();

    const account = accounts.find(
      (record) => record.user.email.toLowerCase() === normalizedEmail
    );
    if (!account) {
      throw new AuthServiceError('Invalid email or password.');
    }

    const candidateHash = await hashPassword(input.password, account.salt);
    if (candidateHash !== account.passwordHash) {
      throw new AuthServiceError('Invalid email or password.');
    }

    const onboardingDone =
      account.user.hasCompletedOnboarding ||
      (await loadOnboardingCompleted(account.user.id));

    const hydratedUser = hydrateUserDefaults(account.user, onboardingDone);
    if (hydratedUser.accountStatus === 'suspended') {
      throw new AuthServiceError(
        'This account has been suspended by Findora moderation.'
      );
    }

    const session = await createSession(hydratedUser.id);
    return { user: hydratedUser, session };
  },

  async restoreSession(): Promise<{
    user: AuthUser;
    session: AuthSession;
  } | null> {
    const rawSession = await getSecureItem(SESSION_KEY);
    if (!rawSession) {
      return null;
    }

    let session: AuthSession;
    try {
      session = JSON.parse(rawSession) as AuthSession;
    } catch {
      await deleteSecureItem(SESSION_KEY);
      return null;
    }

    const expiresAtMs = new Date(session.expiresAt).getTime();
    if (!session.accessToken || Number.isNaN(expiresAtMs) || expiresAtMs <= Date.now()) {
      await deleteSecureItem(SESSION_KEY);
      return null;
    }

    const accounts = await readAccounts();
    const match = accounts.find((record) => record.user.id === session.userId);
    if (!match) {
      await deleteSecureItem(SESSION_KEY);
      return null;
    }

    const onboardingDone =
      match.user.hasCompletedOnboarding ||
      (await loadOnboardingCompleted(match.user.id));

    const hydrated = hydrateUserDefaults(match.user, onboardingDone);
    if (hydrated.accountStatus === 'suspended') {
      await deleteSecureItem(SESSION_KEY);
      return null;
    }

    return {
      user: hydrated,
      session,
    };
  },

  async completeOnboarding(
    userId: string,
    neighbourhood?: string
  ): Promise<AuthUser> {
    await delay(200);

    const accounts = await readAccounts();
    const index = accounts.findIndex((record) => record.user.id === userId);
    if (index === -1) {
      throw new AuthServiceError('Unable to locate user profile.');
    }

    const updatedUser: AuthUser = {
      ...accounts[index].user,
      neighbourhood:
        neighbourhood && neighbourhood.trim().length >= 2
          ? neighbourhood.trim()
          : accounts[index].user.neighbourhood,
      hasCompletedOnboarding: true,
    };

    accounts[index] = {
      ...accounts[index],
      user: updatedUser,
    };
    await writeAccounts(accounts);
    await saveOnboardingCompleted(userId, true);

    return updatedUser;
  },

  async resetOnboarding(userId: string): Promise<AuthUser> {
    const accounts = await readAccounts();
    const index = accounts.findIndex((record) => record.user.id === userId);
    if (index === -1) {
      throw new AuthServiceError('Unable to locate user profile.');
    }

    const updatedUser: AuthUser = {
      ...accounts[index].user,
      hasCompletedOnboarding: false,
    };

    accounts[index] = {
      ...accounts[index],
      user: updatedUser,
    };
    await writeAccounts(accounts);
    await saveOnboardingCompleted(userId, false);

    return updatedUser;
  },

  async updateProfile(
    userId: string,
    updates: UpdateProfileInput
  ): Promise<AuthUser> {
    await delay(250);

    const accounts = await readAccounts();
    const index = accounts.findIndex((record) => record.user.id === userId);
    if (index === -1) {
      throw new AuthServiceError('Unable to locate user profile.');
    }

    const current = hydrateUserDefaults(
      accounts[index].user,
      accounts[index].user.hasCompletedOnboarding
    );

    const updatedUser: AuthUser = {
      ...current,
      fullName:
        updates.fullName && updates.fullName.trim().length >= 2
          ? updates.fullName.trim()
          : current.fullName,
      neighbourhood:
        updates.neighbourhood && updates.neighbourhood.trim().length >= 2
          ? updates.neighbourhood.trim()
          : current.neighbourhood,
      profileImageUri:
        updates.profileImageUri === null
          ? undefined
          : updates.profileImageUri ?? current.profileImageUri,
      privacyPreferences:
        updates.privacyPreferences ?? current.privacyPreferences,
    };

    accounts[index] = {
      ...accounts[index],
      user: updatedUser,
    };
    await writeAccounts(accounts);

    return updatedUser;
  },

  async listRegisteredUsers(): Promise<AuthUser[]> {
    const accounts = await readAccounts();
    return accounts.map((record) =>
      hydrateUserDefaults(record.user, record.user.hasCompletedOnboarding)
    );
  },

  async setAccountStatus(
    targetUserId: string,
    accountStatus: AuthUser['accountStatus']
  ): Promise<void> {
    const accounts = await readAccounts();
    const index = accounts.findIndex(
      (record) => record.user.id === targetUserId
    );
    if (index === -1) {
      return;
    }
    const current = hydrateUserDefaults(
      accounts[index].user,
      accounts[index].user.hasCompletedOnboarding
    );
    accounts[index] = {
      ...accounts[index],
      user: { ...current, accountStatus },
    };
    await writeAccounts(accounts);
  },

  async logout(): Promise<void> {
    await delay(200);
    await deleteSecureItem(SESSION_KEY);
  },
};
