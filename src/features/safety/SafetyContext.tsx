import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../auth/authService';
import { useAuth } from '../auth/AuthContext';

const SAFETY_KEY_PREFIX = 'findora_safety_v2_';

function getStorageKey(userId?: string): string {
  return `${SAFETY_KEY_PREFIX}${userId ?? 'guest'}`;
}

export interface BlockedUserRecord {
  key: string;
  userId?: string;
  displayName: string;
  blockedAt: string;
}

export type ModerationFlagStatus = 'pending_review' | 'resolved' | 'dismissed';

export interface ModerationFlagRecord {
  id: string;
  targetId: string;
  targetType: 'report' | 'conversation' | 'user';
  targetLabel: string;
  reason: string;
  status: ModerationFlagStatus;
  flaggedAt: string;
  resolvedBy?: string;
  resolutionNote?: string;
  resolvedAt?: string;
}

export interface SuspendedAccountRecord {
  key: string;
  userId?: string;
  displayName: string;
  email?: string;
  reason: string;
  suspendedBy: string;
  suspendedAt: string;
}

export type AdminAuditAction =
  | 'hide_report'
  | 'unhide_report'
  | 'suspend_account'
  | 'unsuspend_account'
  | 'resolve_flag'
  | 'dismiss_flag';

export interface AdminAuditEntry {
  id: string;
  action: AdminAuditAction;
  actorName: string;
  targetLabel: string;
  details: string;
  createdAt: string;
}

interface PersistedSafetyState {
  blockedUsers: Record<string, BlockedUserRecord>;
  moderationFlags: ModerationFlagRecord[];
  hiddenReportIds: string[];
  suspendedAccounts: Record<string, SuspendedAccountRecord>;
  auditHistory: AdminAuditEntry[];
}

function buildInitialSafetyState(): PersistedSafetyState {
  const now = Date.now();
  return {
    blockedUsers: {},
    hiddenReportIds: [],
    suspendedAccounts: {},
    moderationFlags: [
      {
        id: 'flag_seed_1',
        targetId: 'rep-11',
        targetType: 'report',
        targetLabel: 'Navy canvas cardholder sleeve',
        reason: 'Duplicate or already resolved',
        status: 'pending_review',
        flaggedAt: new Date(now - 90 * 60_000).toISOString(),
      },
    ],
    auditHistory: [
      {
        id: 'audit_seed_1',
        action: 'resolve_flag',
        actorName: 'Findora Safety Bot',
        targetLabel: 'Oakwood Community Queue',
        details: 'Initialized moderation audit log and privacy filters',
        createdAt: new Date(now - 24 * 3_600_000).toISOString(),
      },
    ],
  };
}

interface SafetyContextValue {
  blockedUsers: BlockedUserRecord[];
  moderationFlags: ModerationFlagRecord[];
  hiddenReportIds: string[];
  suspendedAccounts: SuspendedAccountRecord[];
  auditHistory: AdminAuditEntry[];
  isUserBlocked: (userId?: string, displayName?: string) => boolean;
  blockUser: (params: { userId?: string; displayName: string }) => void;
  unblockUser: (key: string) => void;
  isReportHidden: (reportId: string) => boolean;
  hideReport: (reportId: string, reportTitle: string, reason?: string) => void;
  unhideReport: (reportId: string, reportTitle: string) => void;
  isAccountSuspended: (
    userId?: string,
    displayName?: string,
    email?: string
  ) => boolean;
  suspendAccount: (params: {
    userId?: string;
    displayName: string;
    email?: string;
    reason: string;
  }) => void;
  unsuspendAccount: (key: string, displayName: string, userId?: string) => void;
  submitModerationFlag: (params: {
    targetId: string;
    targetType: 'report' | 'conversation' | 'user';
    targetLabel: string;
    reason: string;
  }) => void;
  resolveModerationFlag: (
    flagId: string,
    decision: 'resolved' | 'dismissed',
    resolutionNote?: string
  ) => void;
  hasModerationFlag: (targetId: string) => ModerationFlagRecord | undefined;
}

const SafetyContext = createContext<SafetyContextValue | undefined>(undefined);

function buildUserKey(userId?: string, displayName?: string): string {
  if (userId && userId.trim().length > 0) {
    return `id:${userId.trim()}`;
  }
  return `name:${(displayName ?? 'neighbour').trim().toLowerCase()}`;
}

export function SafetyProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<PersistedSafetyState>(
    buildInitialSafetyState
  );
  const [isHydrated, setIsHydrated] = useState(false);

  const storageKey = getStorageKey(user?.id);
  const actorName = user?.fullName ?? 'Findora Admin';

  useEffect(() => {
    let mounted = true;
    setIsHydrated(false);
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (mounted) {
          if (raw) {
            const parsed = JSON.parse(raw) as Partial<PersistedSafetyState>;
            const fallback = buildInitialSafetyState();
            setState({
              blockedUsers: parsed.blockedUsers ?? {},
              moderationFlags: Array.isArray(parsed.moderationFlags)
                ? parsed.moderationFlags
                : fallback.moderationFlags,
              hiddenReportIds: Array.isArray(parsed.hiddenReportIds)
                ? parsed.hiddenReportIds
                : [],
              suspendedAccounts: parsed.suspendedAccounts ?? {},
              auditHistory: Array.isArray(parsed.auditHistory)
                ? parsed.auditHistory
                : fallback.auditHistory,
            });
          } else {
            setState(buildInitialSafetyState());
          }
        }
      } catch {
        if (mounted) {
          setState(buildInitialSafetyState());
        }
      } finally {
        if (mounted) {
          setIsHydrated(true);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }
    void AsyncStorage.setItem(storageKey, JSON.stringify(state));
  }, [isHydrated, storageKey, state]);

  const isUserBlocked = useCallback(
    (userId?: string, displayName?: string): boolean => {
      const idKey = userId ? `id:${userId.trim()}` : undefined;
      const nameKey = displayName
        ? `name:${displayName.trim().toLowerCase()}`
        : undefined;

      if (idKey && state.blockedUsers[idKey]) {
        return true;
      }
      if (nameKey && state.blockedUsers[nameKey]) {
        return true;
      }
      return Object.values(state.blockedUsers).some(
        (record) =>
          displayName &&
          record.displayName.trim().toLowerCase() ===
            displayName.trim().toLowerCase()
      );
    },
    [state.blockedUsers]
  );

  const blockUser = useCallback(
    (params: { userId?: string; displayName: string }) => {
      const key = buildUserKey(params.userId, params.displayName);
      const record: BlockedUserRecord = {
        key,
        userId: params.userId,
        displayName: params.displayName.trim() || 'Neighbour',
        blockedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        blockedUsers: {
          ...prev.blockedUsers,
          [key]: record,
        },
      }));
    },
    []
  );

  const unblockUser = useCallback((key: string) => {
    setState((prev) => {
      const next = { ...prev.blockedUsers };
      delete next[key];
      return {
        ...prev,
        blockedUsers: next,
      };
    });
  }, []);

  const isReportHidden = useCallback(
    (reportId: string) => state.hiddenReportIds.includes(reportId),
    [state.hiddenReportIds]
  );

  const hideReport = useCallback(
    (reportId: string, reportTitle: string, reason = 'Flagged by moderation') => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const nextHidden = prev.hiddenReportIds.includes(reportId)
          ? prev.hiddenReportIds
          : [reportId, ...prev.hiddenReportIds];

        const auditEntry: AdminAuditEntry = {
          id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          action: 'hide_report',
          actorName,
          targetLabel: reportTitle,
          details: reason,
          createdAt: nowIso,
        };

        return {
          ...prev,
          hiddenReportIds: nextHidden,
          auditHistory: [auditEntry, ...prev.auditHistory],
        };
      });
    },
    [actorName]
  );

  const unhideReport = useCallback(
    (reportId: string, reportTitle: string) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const auditEntry: AdminAuditEntry = {
          id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          action: 'unhide_report',
          actorName,
          targetLabel: reportTitle,
          details: 'Restored report visibility to public feed',
          createdAt: nowIso,
        };

        return {
          ...prev,
          hiddenReportIds: prev.hiddenReportIds.filter((id) => id !== reportId),
          auditHistory: [auditEntry, ...prev.auditHistory],
        };
      });
    },
    [actorName]
  );

  const isAccountSuspended = useCallback(
    (userId?: string, displayName?: string, email?: string): boolean => {
      const idKey = userId ? `id:${userId.trim()}` : undefined;
      const nameKey = displayName
        ? `name:${displayName.trim().toLowerCase()}`
        : undefined;

      if (idKey && state.suspendedAccounts[idKey]) {
        return true;
      }
      if (nameKey && state.suspendedAccounts[nameKey]) {
        return true;
      }
      return Object.values(state.suspendedAccounts).some(
        (rec) =>
          (displayName &&
            rec.displayName.trim().toLowerCase() ===
              displayName.trim().toLowerCase()) ||
          (email && rec.email?.toLowerCase() === email.trim().toLowerCase())
      );
    },
    [state.suspendedAccounts]
  );

  const suspendAccount = useCallback(
    (params: {
      userId?: string;
      displayName: string;
      email?: string;
      reason: string;
    }) => {
      const key = buildUserKey(params.userId, params.displayName);
      const nowIso = new Date().toISOString();
      const record: SuspendedAccountRecord = {
        key,
        userId: params.userId,
        displayName: params.displayName.trim() || 'Neighbour',
        email: params.email,
        reason: params.reason.trim() || 'Policy violation',
        suspendedBy: actorName,
        suspendedAt: nowIso,
      };

      if (params.userId) {
        void authService.setAccountStatus(params.userId, 'suspended');
      }

      setState((prev) => {
        const auditEntry: AdminAuditEntry = {
          id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          action: 'suspend_account',
          actorName,
          targetLabel: record.displayName,
          details: record.reason,
          createdAt: nowIso,
        };
        return {
          ...prev,
          suspendedAccounts: {
            ...prev.suspendedAccounts,
            [key]: record,
          },
          auditHistory: [auditEntry, ...prev.auditHistory],
        };
      });
    },
    [actorName]
  );

  const unsuspendAccount = useCallback(
    (key: string, displayName: string, userId?: string) => {
      const nowIso = new Date().toISOString();
      if (userId) {
        void authService.setAccountStatus(userId, 'active');
      }

      setState((prev) => {
        const nextSuspended = { ...prev.suspendedAccounts };
        delete nextSuspended[key];

        const auditEntry: AdminAuditEntry = {
          id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          action: 'unsuspend_account',
          actorName,
          targetLabel: displayName,
          details: 'Account reinstated by moderator',
          createdAt: nowIso,
        };

        return {
          ...prev,
          suspendedAccounts: nextSuspended,
          auditHistory: [auditEntry, ...prev.auditHistory],
        };
      });
    },
    [actorName]
  );

  const submitModerationFlag = useCallback(
    (params: {
      targetId: string;
      targetType: 'report' | 'conversation' | 'user';
      targetLabel: string;
      reason: string;
    }) => {
      setState((prev) => {
        const exists = prev.moderationFlags.some(
          (item) =>
            item.targetId === params.targetId && item.status === 'pending_review'
        );
        if (exists) {
          return prev;
        }
        const entry: ModerationFlagRecord = {
          id: `flag_${Date.now()}`,
          targetId: params.targetId,
          targetType: params.targetType,
          targetLabel: params.targetLabel,
          reason: params.reason,
          status: 'pending_review',
          flaggedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          moderationFlags: [entry, ...prev.moderationFlags],
        };
      });
    },
    []
  );

  const resolveModerationFlag = useCallback(
    (
      flagId: string,
      decision: 'resolved' | 'dismissed',
      resolutionNote?: string
    ) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const targetFlag = prev.moderationFlags.find((f) => f.id === flagId);
        const updatedFlags = prev.moderationFlags.map((flag) =>
          flag.id === flagId
            ? {
                ...flag,
                status: decision,
                resolvedBy: actorName,
                resolutionNote:
                  resolutionNote?.trim() ||
                  (decision === 'resolved'
                    ? 'Action taken by moderator'
                    : 'No violation found'),
                resolvedAt: nowIso,
              }
            : flag
        );

        const auditEntry: AdminAuditEntry = {
          id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          action: decision === 'resolved' ? 'resolve_flag' : 'dismiss_flag',
          actorName,
          targetLabel: targetFlag?.targetLabel ?? flagId,
          details:
            resolutionNote?.trim() ||
            (decision === 'resolved'
              ? 'Abuse report resolved'
              : 'Abuse report dismissed'),
          createdAt: nowIso,
        };

        return {
          ...prev,
          moderationFlags: updatedFlags,
          auditHistory: [auditEntry, ...prev.auditHistory],
        };
      });
    },
    [actorName]
  );

  const hasModerationFlag = useCallback(
    (targetId: string) =>
      state.moderationFlags.find((item) => item.targetId === targetId),
    [state.moderationFlags]
  );

  const blockedUsersList = useMemo(
    () => Object.values(state.blockedUsers),
    [state.blockedUsers]
  );

  const suspendedAccountsList = useMemo(
    () => Object.values(state.suspendedAccounts),
    [state.suspendedAccounts]
  );

  const value = useMemo<SafetyContextValue>(
    () => ({
      blockedUsers: blockedUsersList,
      moderationFlags: state.moderationFlags,
      hiddenReportIds: state.hiddenReportIds,
      suspendedAccounts: suspendedAccountsList,
      auditHistory: state.auditHistory,
      isUserBlocked,
      blockUser,
      unblockUser,
      isReportHidden,
      hideReport,
      unhideReport,
      isAccountSuspended,
      suspendAccount,
      unsuspendAccount,
      submitModerationFlag,
      resolveModerationFlag,
      hasModerationFlag,
    }),
    [
      blockedUsersList,
      state.moderationFlags,
      state.hiddenReportIds,
      suspendedAccountsList,
      state.auditHistory,
      isUserBlocked,
      blockUser,
      unblockUser,
      isReportHidden,
      hideReport,
      unhideReport,
      isAccountSuspended,
      suspendAccount,
      unsuspendAccount,
      submitModerationFlag,
      resolveModerationFlag,
      hasModerationFlag,
    ]
  );

  return (
    <SafetyContext.Provider value={value}>{children}</SafetyContext.Provider>
  );
}

export function useSafety(): SafetyContextValue {
  const context = useContext(SafetyContext);
  if (!context) {
    throw new Error('useSafety must be used within a SafetyProvider');
  }
  return context;
}
