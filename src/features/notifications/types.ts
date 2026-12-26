export type NotificationCategory =
  | 'new_message'
  | 'report_match'
  | 'saved_update'
  | 'status_change'
  | 'community_response';

export type NotificationPermissionStatus =
  | 'granted'
  | 'denied'
  | 'undetermined'
  | 'unavailable';

export interface NotificationPreferences {
  newMessages: boolean;
  reportMatches: boolean;
  savedReportUpdates: boolean;
  statusChanges: boolean;
  communityResponses: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  newMessages: true,
  reportMatches: true,
  savedReportUpdates: true,
  statusChanges: true,
  communityResponses: true,
};

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  createdAt: string; // ISO-8601 UTC timestamp
  unread: boolean;
  reportId?: string;
  conversationId?: string;
}

export interface PersistedNotificationsState {
  notifications: AppNotification[];
  preferences: NotificationPreferences;
}
