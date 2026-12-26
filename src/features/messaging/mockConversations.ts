import { PersistedMessagingState } from './types';

const now = Date.now();
const MIN = 60_000;
const HOUR = 3_600_000;

export function buildInitialMessagingState(): PersistedMessagingState {
  return {
    conversations: [
      {
        id: 'conv-1',
        reportId: 'rep-1',
        reportTitle: 'Golden tabby cat with blue collar',
        reportType: 'lost',
        participantId: 'usr-ananya',
        participantName: 'Ananya R.',
        participantNeighbourhood: 'Oakwood Park',
        unreadCount: 2,
        lastMessagePreview:
          'I can meet near the Elm St bakery patio in 15 minutes if Milo is still there!',
        lastMessageAt: new Date(now - 12 * MIN).toISOString(),
        isBlocked: false,
        isReported: false,
      },
      {
        id: 'conv-2',
        reportId: 'rep-2',
        reportTitle: 'Set of 3 house keys with brass tag',
        reportType: 'found',
        participantId: 'usr-karthik',
        participantName: 'Karthik M.',
        participantNeighbourhood: 'Oakwood Park',
        unreadCount: 0,
        lastMessagePreview:
          'Thanks! The park kiosk staff confirmed they have it logged.',
        lastMessageAt: new Date(now - 2 * HOUR).toISOString(),
        isBlocked: false,
        isReported: false,
      },
    ],
    messagesByConversation: {
      'conv-1': [
        {
          id: 'msg-101',
          conversationId: 'conv-1',
          senderId: 'usr-ananya',
          senderName: 'Ananya R.',
          body: 'Hi! Thank you so much for keeping an eye out for Milo near Elm St.',
          createdAt: new Date(now - 28 * MIN).toISOString(),
          isRead: false,
        },
        {
          id: 'msg-102',
          conversationId: 'conv-1',
          senderId: 'usr-ananya',
          senderName: 'Ananya R.',
          body: 'I can meet near the Elm St bakery patio in 15 minutes if Milo is still there!',
          createdAt: new Date(now - 12 * MIN).toISOString(),
          isRead: false,
        },
      ],
      'conv-2': [
        {
          id: 'msg-201',
          conversationId: 'conv-2',
          senderId: 'usr-karthik',
          senderName: 'Karthik M.',
          body: 'I left the keys at the North Playground security kiosk before 5 PM.',
          createdAt: new Date(now - 2.5 * HOUR).toISOString(),
          isRead: true,
        },
        {
          id: 'msg-202',
          conversationId: 'conv-2',
          senderId: 'self',
          senderName: 'You',
          body: 'Thanks! The park kiosk staff confirmed they have it logged.',
          createdAt: new Date(now - 2 * HOUR).toISOString(),
          isRead: true,
        },
      ],
    },
  };
}
