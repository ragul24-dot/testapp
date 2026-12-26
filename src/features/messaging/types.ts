import { ReportType } from '../reports/types';

export type MessageReportReason =
  | 'harassment'
  | 'scam_or_spam'
  | 'personal_info_request'
  | 'unsafe_meetup';

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string; // ISO-8601 UTC timestamp
  isRead: boolean;
}

export interface Conversation {
  id: string;
  reportId: string;
  reportTitle: string;
  reportType: ReportType;
  participantId: string;
  participantName: string;
  participantNeighbourhood: string;
  unreadCount: number;
  lastMessagePreview: string;
  lastMessageAt: string;
  isBlocked: boolean;
  isReported: boolean;
  reportedReason?: MessageReportReason;
}

export interface PersistedMessagingState {
  conversations: Conversation[];
  messagesByConversation: Record<string, ChatMessage[]>;
}
