import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  PersistedNotificationsState,
} from './types';

const now = Date.now();
const MIN = 60_000;
const HOUR = 3_600_000;

export function buildInitialNotificationsState(): PersistedNotificationsState {
  return {
    preferences: DEFAULT_NOTIFICATION_PREFERENCES,
    notifications: [
      {
        id: 'notif-msg-1',
        category: 'new_message',
        title: 'New message from Ananya R.',
        body: 'I can meet near the Elm St bakery patio in 15 minutes if Milo is still there!',
        createdAt: new Date(now - 12 * MIN).toISOString(),
        unread: true,
        conversationId: 'conv-1',
        reportId: 'rep-1',
      },
      {
        id: 'notif-match-1',
        category: 'report_match',
        title: 'Possible match near Oakwood Park',
        body: 'A found keys report ("Set of 3 house keys with brass tag") matches recent key searches in your neighbourhood.',
        createdAt: new Date(now - 45 * MIN).toISOString(),
        unread: true,
        reportId: 'rep-2',
      },
      {
        id: 'notif-saved-1',
        category: 'saved_update',
        title: 'Saved report update',
        body: 'Maple Grove community posted an updated location hint for "Brown leather bi-fold wallet".',
        createdAt: new Date(now - 4 * HOUR).toISOString(),
        unread: true,
        reportId: 'rep-3',
      },
      {
        id: 'notif-status-1',
        category: 'status_change',
        title: 'Item marked Reunited',
        body: '"White wireless earbuds charging case" near Central Library was safely returned to its owner.',
        createdAt: new Date(now - 26 * HOUR).toISOString(),
        unread: false,
        reportId: 'rep-4',
      },
      {
        id: 'notif-community-1',
        category: 'community_response',
        title: 'New community tip received',
        body: 'A neighbour spotted a golden tabby near Elm St & 4th Ave Bakery earlier this morning.',
        createdAt: new Date(now - 2 * HOUR).toISOString(),
        unread: false,
        reportId: 'rep-1',
      },
    ],
  };
}
