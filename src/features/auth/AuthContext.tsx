import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authService, AuthServiceError } from './authService';
import {
  AuthSession,
  AuthUser,
  LoginInput,
  SignUpInput,
  UpdateProfileInput,
} from './types';

interface AuthContextValue {
  user: AuthUser | null;
  session: AuthSession | null;
  isInitializing: boolean;
  isAuthenticating: boolean;
  authError: string | null;
  signUp: (input: SignUpInput) => Promise<boolean>;
  login: (input: LoginInput) => Promise<boolean>;
  updateProfile: (updates: UpdateProfileInput) => Promise<boolean>;
  completeOnboarding: (neighbourhood?: string) => Promise<void>;
  skipOnboarding: () => Promise<void>;
  replayOnboarding: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const restored = await authService.restoreSession();
        if (mounted && restored) {
          setUser(restored.user);
          setSession(restored.session);
        }
      } catch {
        if (mounted) {
          setUser(null);
          setSession(null);
        }
      } finally {
        if (mounted) {
          setIsInitializing(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const signUp = useCallback(async (input: SignUpInput): Promise<boolean> => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const result = await authService.signUp(input);
      setUser(result.user);
      setSession(result.session);
      return true;
    } catch (error) {
      const message =
        error instanceof AuthServiceError
          ? error.message
          : 'Unable to create account right now. Please try again.';
      setAuthError(message);
      return false;
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const login = useCallback(async (input: LoginInput): Promise<boolean> => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const result = await authService.login(input);
      setUser(result.user);
      setSession(result.session);
      return true;
    } catch (error) {
      const message =
        error instanceof AuthServiceError
          ? error.message
          : 'Unable to sign in right now. Please try again.';
      setAuthError(message);
      return false;
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const completeOnboarding = useCallback(
    async (neighbourhood?: string): Promise<void> => {
      if (!user) {
        return;
      }
      setIsAuthenticating(true);
      setAuthError(null);
      try {
        const updatedUser = await authService.completeOnboarding(
          user.id,
          neighbourhood
        );
        setUser(updatedUser);
      } catch (error) {
        const message =
          error instanceof AuthServiceError
            ? error.message
            : 'Unable to save onboarding preferences.';
        setAuthError(message);
      } finally {
        setIsAuthenticating(false);
      }
    },
    [user]
  );

  const skipOnboarding = useCallback(async (): Promise<void> => {
    await completeOnboarding();
  }, [completeOnboarding]);

  const replayOnboarding = useCallback(async (): Promise<void> => {
    if (!user) {
      return;
    }
    const updatedUser = await authService.resetOnboarding(user.id);
    setUser(updatedUser);
  }, [user]);

  const updateProfile = useCallback(
    async (updates: UpdateProfileInput): Promise<boolean> => {
      if (!user) {
        return false;
      }
      setIsAuthenticating(true);
      setAuthError(null);
      try {
        const updatedUser = await authService.updateProfile(user.id, updates);
        setUser(updatedUser);
        return true;
      } catch (error) {
        const message =
          error instanceof AuthServiceError
            ? error.message
            : 'Unable to update profile settings.';
        setAuthError(message);
        return false;
      } finally {
        setIsAuthenticating(false);
      }
    },
    [user]
  );

  const logout = useCallback(async (): Promise<void> => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      await authService.logout();
      setUser(null);
      setSession(null);
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      isInitializing,
      isAuthenticating,
      authError,
      signUp,
      login,
      updateProfile,
      completeOnboarding,
      skipOnboarding,
      replayOnboarding,
      logout,
      clearError,
    }),
    [
      user,
      session,
      isInitializing,
      isAuthenticating,
      authError,
      signUp,
      login,
      updateProfile,
      completeOnboarding,
      skipOnboarding,
      replayOnboarding,
      logout,
      clearError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
