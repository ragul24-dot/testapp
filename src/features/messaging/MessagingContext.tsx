import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../auth/AuthContext';
import { LostFoundReport } from '../reports/types';
import { buildInitialMessagingState } from './mockConversations';
import {
  ChatMessage,
  Conversation,
  MessageReportReason,
  PersistedMessagingState,
} from './types';

const MESSAGING_KEY_PREFIX = 'findora_messaging_v1_';

function getStorageKey(userId?: string): string {
  return `${MESSAGING_KEY_PREFIX}${userId ?? 'guest'}`;
}

interface MessagingContextValue {
  conversations: Conversation[];
  totalUnreadCount: number;
  getMessages: (conversationId: string) => ChatMessage[];
  getConversationById: (conversationId: string) => Conversation | undefined;
  openOrCreateConversationForReport: (report: LostFoundReport) => Conversation;
  sendMessage: (conversationId: string, body: string) => ChatMessage | null;
  markConversationRead: (conversationId: string) => void;
  toggleBlockConversation: (conversationId: string) => void;
  reportConversation: (
    conversationId: string,
    reason: MessageReportReason
  ) => void;
}

const MessagingContext = createContext<MessagingContextValue | undefined>(
  undefined
);

export function MessagingProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [state, setState] = useState<PersistedMessagingState>(
    buildInitialMessagingState
  );
  const [isHydrated, setIsHydrated] = useState(false);

  const storageKey = getStorageKey(user?.id);

  useEffect(() => {
    let mounted = true;
    setIsHydrated(false);

    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (mounted) {
          if (raw) {
            const parsed = JSON.parse(raw) as PersistedMessagingState;
            if (Array.isArray(parsed.conversations)) {
              setState(parsed);
            } else {
              setState(buildInitialMessagingState());
            }
          } else {
            setState(buildInitialMessagingState());
          }
        }
      } catch {
        if (mounted) {
          setState(buildInitialMessagingState());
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

  const totalUnreadCount = useMemo(
    () =>
      state.conversations.reduce(
        (sum, conv) => sum + (conv.isBlocked ? 0 : conv.unreadCount),
        0
      ),
    [state.conversations]
  );

  const getMessages = useCallback(
    (conversationId: string): ChatMessage[] =>
      state.messagesByConversation[conversationId] ?? [],
    [state.messagesByConversation]
  );

  const getConversationById = useCallback(
    (conversationId: string): Conversation | undefined =>
      state.conversations.find((item) => item.id === conversationId),
    [state.conversations]
  );

  const openOrCreateConversationForReport = useCallback(
    (report: LostFoundReport): Conversation => {
      const existing = state.conversations.find(
        (conv) => conv.reportId === report.id
      );
      if (existing) {
        return existing;
      }

      const displayParticipant = report.privacySettings.showReporterName
        ? report.reporterName
        : 'Verified Neighbour';

      const newConv: Conversation = {
        id: `conv_${report.id}_${Date.now()}`,
        reportId: report.id,
        reportTitle: report.title,
        reportType: report.type,
        participantId: report.reporterId ?? `usr_${report.id}`,
        participantName: displayParticipant,
        participantNeighbourhood: report.neighbourhood,
        unreadCount: 0,
        lastMessagePreview:
          'Started safe conversation about this neighbourhood report.',
        lastMessageAt: new Date().toISOString(),
        isBlocked: false,
        isReported: false,
      };

      setState((prev) => ({
        conversations: [newConv, ...prev.conversations],
        messagesByConversation: {
          ...prev.messagesByConversation,
          [newConv.id]: [],
        },
      }));

      return newConv;
    },
    [state.conversations]
  );

  const markConversationRead = useCallback((conversationId: string) => {
    setState((prev) => {
      const target = prev.conversations.find((c) => c.id === conversationId);
      if (!target || target.unreadCount === 0) {
        return prev;
      }

      const existingMsgs = prev.messagesByConversation[conversationId] ?? [];
      return {
        conversations: prev.conversations.map((conv) =>
          conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
        ),
        messagesByConversation: {
          ...prev.messagesByConversation,
          [conversationId]: existingMsgs.map((msg) => ({
            ...msg,
            isRead: true,
          })),
        },
      };
    });
  }, []);

  const sendMessage = useCallback(
    (conversationId: string, body: string): ChatMessage | null => {
      const target = state.conversations.find((c) => c.id === conversationId);
      if (!target || target.isBlocked) {
        return null;
      }

      const newMessage: ChatMessage = {
        id: `msg_${Date.now()}`,
        conversationId,
        senderId: user?.id ?? 'self',
        senderName: user?.fullName ?? 'You',
        body: body.trim(),
        createdAt: new Date().toISOString(),
        isRead: true,
      };

      setState((prev) => {
        const existingMsgs = prev.messagesByConversation[conversationId] ?? [];
        const updatedConvs = prev.conversations
          .map((conv) =>
            conv.id === conversationId
              ? {
                  ...conv,
                  unreadCount: 0,
                  lastMessagePreview: newMessage.body,
                  lastMessageAt: newMessage.createdAt,
                }
              : conv
          )
          .sort(
            (a, b) =>
              new Date(b.lastMessageAt).getTime() -
              new Date(a.lastMessageAt).getTime()
          );

        return {
          conversations: updatedConvs,
          messagesByConversation: {
            ...prev.messagesByConversation,
            [conversationId]: [...existingMsgs, newMessage],
          },
        };
      });

      return newMessage;
    },
    [state.conversations, user?.id, user?.fullName]
  );

  const toggleBlockConversation = useCallback((conversationId: string) => {
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              isBlocked: !conv.isBlocked,
              unreadCount: 0,
            }
          : conv
      ),
    }));
  }, []);

  const reportConversation = useCallback(
    (conversationId: string, reason: MessageReportReason) => {
      setState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((conv) =>
          conv.id === conversationId
            ? {
                ...conv,
                isReported: true,
                reportedReason: reason,
              }
            : conv
        ),
      }));
    },
    []
  );

  const value = useMemo<MessagingContextValue>(
    () => ({
      conversations: state.conversations,
      totalUnreadCount,
      getMessages,
      getConversationById,
      openOrCreateConversationForReport,
      sendMessage,
      markConversationRead,
      toggleBlockConversation,
      reportConversation,
    }),
    [
      state.conversations,
      totalUnreadCount,
      getMessages,
      getConversationById,
      openOrCreateConversationForReport,
      sendMessage,
      markConversationRead,
      toggleBlockConversation,
      reportConversation,
    ]
  );

  return (
    <MessagingContext.Provider value={value}>
      {children}
    </MessagingContext.Provider>
  );
}

export function useMessaging(): MessagingContextValue {
  const context = useContext(MessagingContext);
  if (!context) {
    throw new Error('useMessaging must be used within a MessagingProvider');
  }
  return context;
}
