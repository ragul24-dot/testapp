import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  Button,
  Card,
  EmptyState,
  SafetyBanner,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import {
  MAX_MESSAGE_LENGTH,
  validateMessageBody,
} from '../features/messaging/messageValidation';
import { useMessaging } from '../features/messaging/MessagingContext';
import {
  ChatMessage,
  MessageReportReason,
} from '../features/messaging/types';
import { useSafety } from '../features/safety/SafetyContext';
import { analyzeSuspiciousContent } from '../features/safety/safetyService';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';

type ChatThreadScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'ChatThread'
>;

const REPORT_REASONS: { id: MessageReportReason; label: string }[] = [
  { id: 'personal_info_request', label: 'Asked for personal phone or email' },
  { id: 'scam_or_spam', label: 'Suspicious reward, payment, or spam' },
  { id: 'harassment', label: 'Harassment or abusive language' },
  { id: 'unsafe_meetup', label: 'Unsafe or private meetup request' },
];

function formatMessageTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return parsed.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ChatThreadScreen({
  route,
  navigation,
}: ChatThreadScreenProps) {
  const { conversationId } = route.params;
  const { user } = useAuth();
  const {
    getConversationById,
    getMessages,
    sendMessage,
    markConversationRead,
    toggleBlockConversation,
    reportConversation,
  } = useMessaging();
  const { blockUser, submitModerationFlag } = useSafety();

  const conversation = getConversationById(conversationId);
  const messages = getMessages(conversationId);

  const [draft, setDraft] = useState('');
  const [validationError, setValidationError] = useState<string | undefined>();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState<MessageReportReason>(
    'personal_info_request'
  );

  useEffect(() => {
    markConversationRead(conversationId);
  }, [conversationId, markConversationRead]);

  if (!conversation) {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Conversation not found"
          subtitle="This neighbourhood chat may have been removed."
          iconName="chatbubbles-outline"
          actionLabel="Back to Messages"
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  const handleSend = () => {
    const error = validateMessageBody(draft);
    if (error) {
      setValidationError(error);
      return;
    }

    const sent = sendMessage(conversation.id, draft);
    if (sent) {
      setDraft('');
      setValidationError(undefined);
    }
  };

  const handleToggleBlock = () => {
    if (conversation.isBlocked) {
      toggleBlockConversation(conversation.id);
      return;
    }

    Alert.alert(
      'Block User',
      `Block ${conversation.participantName} from messaging you about "${conversation.reportTitle}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: () => {
            toggleBlockConversation(conversation.id);
            blockUser({
              userId: conversation.participantId,
              displayName: conversation.participantName,
            });
          },
        },
      ]
    );
  };

  const handleSubmitReport = () => {
    const reasonLabel =
      REPORT_REASONS.find((r) => r.id === selectedReason)?.label ??
      selectedReason;
    reportConversation(conversation.id, selectedReason);
    submitModerationFlag({
      targetId: conversation.id,
      targetType: 'conversation',
      targetLabel: `Chat with ${conversation.participantName}`,
      reason: reasonLabel,
    });
    if (!conversation.isBlocked) {
      toggleBlockConversation(conversation.id);
      blockUser({
        userId: conversation.participantId,
        displayName: conversation.participantName,
      });
    }
    setIsReportModalOpen(false);
    Alert.alert(
      'Conversation Reported',
      'We added a moderation flag and blocked further messages in this thread.'
    );
  };

  const threadSuspicion = analyzeSuspiciousContent(
    `${draft} ${messages.map((m) => m.body).join(' ')}`
  );

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMine = item.senderId === 'self' || item.senderId === user?.id;

    return (
      <View
        style={[
          styles.bubbleRow,
          isMine ? styles.bubbleRowMine : styles.bubbleRowTheirs,
        ]}
      >
        <View
          style={[
            styles.bubble,
            isMine ? styles.bubbleMine : styles.bubbleTheirs,
          ]}
        >
          <Text
            style={[
              typography.caption,
              styles.senderLabel,
              isMine ? styles.senderMine : styles.senderTheirs,
            ]}
          >
            {isMine ? 'You' : item.senderName}
          </Text>
          <Text
            style={[
              typography.body,
              isMine ? styles.bodyMine : styles.bodyTheirs,
            ]}
          >
            {item.body}
          </Text>
          <Text
            style={[
              typography.caption,
              styles.msgTime,
              isMine ? styles.timeMine : styles.timeTheirs,
            ]}
          >
            {formatMessageTime(item.createdAt)}
            {isMine ? ' · Sent' : ''}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.contextHeader}>
        <View style={styles.contextLeft}>
          <Text style={[typography.cardTitle, styles.participantTitle]}>
            {conversation.participantName} ·{' '}
            {conversation.participantNeighbourhood}
          </Text>
          <Pressable
            onPress={() =>
              navigation.navigate('ReportDetail', {
                reportId: conversation.reportId,
              })
            }
            accessibilityRole="button"
          >
            <Text style={[typography.caption, styles.linkedReportLink]} numberOfLines={1}>
              Re: {conversation.reportTitle} (View Report)
            </Text>
          </Pressable>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={handleToggleBlock}
            accessibilityRole="button"
            accessibilityLabel={
              conversation.isBlocked ? 'Unblock user' : 'Block user'
            }
            style={[
              styles.iconActionBtn,
              conversation.isBlocked && styles.iconActionDanger,
            ]}
          >
            <AppIcon
              name="ban-outline"
              size="sm"
              color={
                conversation.isBlocked ? colors.errorText : colors.textSecondary
              }
            />
          </Pressable>

          <Pressable
            onPress={() => setIsReportModalOpen(true)}
            disabled={conversation.isReported}
            accessibilityRole="button"
            accessibilityLabel="Report conversation"
            style={[
              styles.iconActionBtn,
              conversation.isReported && styles.iconActionDanger,
            ]}
          >
            <AppIcon
              name="flag-outline"
              size="sm"
              color={
                conversation.isReported
                  ? colors.errorText
                  : colors.textSecondary
              }
            />
          </Pressable>
        </View>
      </View>

      {conversation.isReported ? (
        <View style={styles.bannerPadding}>
          <SafetyBanner
            title="Reported for Safety Review"
            description="This conversation has been flagged and muted."
            tone="warning"
            iconName="flag-outline"
          />
        </View>
      ) : null}

      {threadSuspicion.level !== 'none' ? (
        <View style={styles.bannerPadding}>
          <SafetyBanner
            title="Suspicious Content Caution"
            description={threadSuspicion.warnings[0]}
            tone="warning"
            iconName="warning-outline"
          />
        </View>
      ) : null}

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        showsVerticalScrollIndicator={false}
        renderItem={renderMessage}
        ListEmptyComponent={
          <EmptyState
            title={`Message ${conversation.participantName}`}
            subtitle="Coordinate safely using public landmarks. Personal phone numbers and email addresses are blocked automatically."
            iconName="shield-checkmark-outline"
          />
        }
      />

      {conversation.isBlocked ? (
        <Card variant="subtle" style={styles.blockedBar}>
          <Text style={[typography.body, styles.blockedText]}>
            You blocked this conversation. Unblock to send messages again.
          </Text>
          <Button
            label="Unblock"
            variant="outline"
            size="sm"
            fullWidth={false}
            onPress={handleToggleBlock}
          />
        </Card>
      ) : (
        <View style={styles.composerContainer}>
          {validationError ? (
            <View style={styles.errorBanner} accessibilityLiveRegion="polite">
              <AppIcon
                name="shield-outline"
                size="sm"
                color={colors.errorText}
              />
              <Text style={[typography.caption, styles.errorText]}>
                {validationError}
              </Text>
            </View>
          ) : null}

          <View style={styles.composerRow}>
            <TextInput
              value={draft}
              onChangeText={(value) => {
                setDraft(value);
                if (validationError) {
                  setValidationError(undefined);
                }
              }}
              placeholder="Write a safe message (no phone/email)..."
              placeholderTextColor={colors.textMuted}
              maxLength={MAX_MESSAGE_LENGTH}
              multiline
              style={styles.input}
              accessibilityLabel="Message input"
            />
            <Pressable
              onPress={handleSend}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              style={({ pressed }) => [
                styles.sendButton,
                pressed && styles.sendPressed,
              ]}
            >
              <AppIcon
                name="send"
                size="sm"
                color={colors.textOnPrimary}
              />
            </Pressable>
          </View>
        </View>
      )}

      <Modal
        visible={isReportModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsReportModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={[typography.sectionTitle, styles.modalTitle]}>
                Report Conversation
              </Text>
              <Pressable
                onPress={() => setIsReportModalOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
              >
                <AppIcon name="close" size="md" color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.reasonsList}>
              {REPORT_REASONS.map((reason) => {
                const active = selectedReason === reason.id;
                return (
                  <Pressable
                    key={reason.id}
                    onPress={() => setSelectedReason(reason.id)}
                    style={[
                      styles.reasonCard,
                      active && styles.reasonCardActive,
                    ]}
                  >
                    <AppIcon
                      name={
                        active ? 'radio-button-on' : 'radio-button-off-outline'
                      }
                      size="sm"
                      color={active ? colors.errorText : colors.textMuted}
                    />
                    <Text style={[typography.body, styles.reasonText]}>
                      {reason.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <View style={styles.modalHalf}>
                <Button
                  label="Cancel"
                  variant="outline"
                  onPress={() => setIsReportModalOpen(false)}
                />
              </View>
              <View style={styles.modalConfirm}>
                <Button
                  label="Report & Block"
                  leftIcon="flag-outline"
                  variant="danger"
                  onPress={handleSubmitReport}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contextHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  contextLeft: {
    flex: 1,
    gap: 2,
  },
  participantTitle: {
    color: colors.textPrimary,
  },
  linkedReportLink: {
    color: colors.primary,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActionDanger: {
    backgroundColor: colors.errorBg,
  },
  bannerPadding: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  messagesList: {
    padding: spacing.lg,
    gap: spacing.md,
    flexGrow: 1,
  },
  bubbleRow: {
    flexDirection: 'row',
  },
  bubbleRowMine: {
    justifyContent: 'flex-end',
  },
  bubbleRowTheirs: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.lg,
    gap: 3,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleTheirs: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderBottomLeftRadius: 4,
  },
  senderLabel: {
    fontWeight: '700',
    fontSize: 11,
  },
  senderMine: {
    color: colors.primaryLight,
  },
  senderTheirs: {
    color: colors.primaryDark,
  },
  bodyMine: {
    color: colors.textOnPrimary,
  },
  bodyTheirs: {
    color: colors.textPrimary,
  },
  msgTime: {
    fontSize: 10,
    alignSelf: 'flex-end',
  },
  timeMine: {
    color: colors.primaryLight,
  },
  timeTheirs: {
    color: colors.textMuted,
  },
  blockedBar: {
    margin: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  blockedText: {
    color: colors.textSecondary,
    flex: 1,
  },
  composerContainer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    gap: spacing.xs,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.sm,
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  errorText: {
    color: colors.errorText,
    flex: 1,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: touchTarget.min,
    maxHeight: 110,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    color: colors.textPrimary,
    fontSize: 15,
  },
  sendButton: {
    width: touchTarget.min,
    height: touchTarget.min,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendPressed: {
    backgroundColor: colors.primaryPressed,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: touchTarget.min,
  },
  modalTitle: {
    color: colors.textPrimary,
  },
  reasonsList: {
    gap: spacing.sm,
  },
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  reasonCardActive: {
    borderColor: colors.errorBorder,
    backgroundColor: colors.errorBg,
  },
  reasonText: {
    color: colors.textPrimary,
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modalHalf: {
    flex: 1,
  },
  modalConfirm: {
    flex: 1.5,
  },
});
