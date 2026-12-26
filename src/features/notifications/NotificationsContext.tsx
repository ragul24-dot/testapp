import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { buildInitialNotificationsState } from './mockNotifications';
import {
  getNotificationPermissionStatus,
  isCategoryEnabled,
  openDeviceNotificationSettings,
  requestNotificationPermission,
  triggerLocalNotificationIfPermitted,
} from './notificationsService';
import {
  AppNotification,
  DEFAULT_NOTIFICATION_PREFERENCES,
  NotificationCategory,
  NotificationPermissionStatus,
  NotificationPreferences,
  PersistedNotificationsState,
} from './types';

const NOTIFICATIONS_KEY_PREFIX = 'findora_notifications_v1_';

function getStorageKey(userId?: string): string {
  return `${NOTIFICATIONS_KEY_PREFIX}${userId ?? 'guest'}`;
}

export interface PushNotificationInput {
  category: NotificationCategory;
  title: string;
  body: string;
  reportId?: string;
  conversationId?: string;
}

interface NotificationsContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  preferences: NotificationPreferences;
  permissionStatus: NotificationPermissionStatus;
  refreshPermissionStatus: () => Promise<void>;
  requestPermissions: () => Promise<NotificationPermissionStatus>;
  openSystemSettings: () => Promise<boolean>;
  markAsRead: (id: string) => void;
  toggleReadStatus: (id: string) => void;
  markAllAsRead: () => void;
  clearAllNotifications: () => void;
  updatePreference: (
    key: keyof NotificationPreferences,
    value: boolean
  ) => void;
  pushNotification: (input: PushNotificationInput) => void;
}

const NotificationsContext = createContext<
  NotificationsContextValue | undefined
>(undefined);

export function NotificationsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const [state, setState] = useState<PersistedNotificationsState>(
    buildInitialNotificationsState
  );
  const [permissionStatus, setPermissionStatus] =
    useState<NotificationPermissionStatus>('undetermined');
  const [isHydrated, setIsHydrated] = useState(false);

  const storageKey = getStorageKey(user?.id);

  const refreshPermissionStatus = useCallback(async () => {
    const status = await getNotificationPermissionStatus();
    setPermissionStatus(status);
  }, []);

  useEffect(() => {
    void refreshPermissionStatus();
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshPermissionStatus();
      }
    });
    return () => subscription.remove();
  }, [refreshPermissionStatus]);

  useEffect(() => {
    let mounted = true;
    setIsHydrated(false);

    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (mounted) {
          if (raw) {
            const parsed = JSON.parse(raw) as PersistedNotificationsState;
            setState({
              notifications: Array.isArray(parsed.notifications)
                ? parsed.notifications
                : buildInitialNotificationsState().notifications,
              preferences:
                parsed.preferences ?? DEFAULT_NOTIFICATION_PREFERENCES,
            });
          } else {
            setState(buildInitialNotificationsState());
          }
        }
      } catch {
        if (mounted) {
          setState(buildInitialNotificationsState());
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

  const unreadCount = useMemo(
    () => state.notifications.filter((item) => item.unread).length,
    [state.notifications]
  );

  const requestPermissions =
    useCallback(async (): Promise<NotificationPermissionStatus> => {
      const next = await requestNotificationPermission();
      setPermissionStatus(next);
      return next;
    }, []);

  const openSystemSettings = useCallback(async (): Promise<boolean> => {
    return openDeviceNotificationSettings();
  }, []);

  const markAsRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) =>
        item.id === id ? { ...item, unread: false } : item
      ),
    }));
  }, []);

  const toggleReadStatus = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) =>
        item.id === id ? { ...item, unread: !item.unread } : item
      ),
    }));
  }, []);

  const markAllAsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) => ({
        ...item,
        unread: false,
      })),
    }));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: [],
    }));
  }, []);

  const updatePreference = useCallback(
    (key: keyof NotificationPreferences, value: boolean) => {
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          [key]: value,
        },
      }));
    },
    []
  );

  const pushNotification = useCallback(
    (input: PushNotificationInput) => {
      if (!isCategoryEnabled(input.category, state.preferences)) {
        return;
      }

      const item: AppNotification = {
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        category: input.category,
        title: input.title,
        body: input.body,
        createdAt: new Date().toISOString(),
        unread: true,
        reportId: input.reportId,
        conversationId: input.conversationId,
      };

      setState((prev) => ({
        ...prev,
        notifications: [item, ...prev.notifications],
      }));

      void triggerLocalNotificationIfPermitted(
        input.title,
        input.body,
        permissionStatus
      );
    },
    [state.preferences, permissionStatus]
  );

  const value = useMemo<NotificationsContextValue>(
    () => ({
      notifications: state.notifications,
      unreadCount,
      preferences: state.preferences,
      permissionStatus,
      refreshPermissionStatus,
      requestPermissions,
      openSystemSettings,
      markAsRead,
      toggleReadStatus,
      markAllAsRead,
      clearAllNotifications,
      updatePreference,
      pushNotification,
    }),
    [
      state.notifications,
      state.preferences,
      unreadCount,
      permissionStatus,
      refreshPermissionStatus,
      requestPermissions,
      openSystemSettings,
      markAsRead,
      toggleReadStatus,
      markAllAsRead,
      clearAllNotifications,
      updatePreference,
      pushNotification,
    ]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsContextValue {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error(
      'useNotifications must be used within a NotificationsProvider'
    );
  }
  return context;
}
