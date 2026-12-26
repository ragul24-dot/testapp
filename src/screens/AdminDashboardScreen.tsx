import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AdminRoleGuard,
  AppIcon,
  Button,
  Card,
  EmptyState,
  StatusBadge,
} from '../components';
import { authService } from '../features/auth/authService';
import { AuthUser } from '../features/auth/types';
import { useReports } from '../features/reports/ReportsContext';
import {
  AdminAuditAction,
  ModerationFlagRecord,
  useSafety,
} from '../features/safety/SafetyContext';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';
import { formatRelativeTime } from '../utils/formatters';

type AdminDashboardScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'AdminDashboard'
>;

type AdminTab = 'flagged' | 'reports' | 'users' | 'audit';

interface DirectoryUser {
  key: string;
  userId?: string;
  displayName: string;
  email?: string;
  neighbourhood: string;
  role: AuthUser['role'];
  reportsCount: number;
}

const ADMIN_TABS: { id: AdminTab; label: string }[] = [
  { id: 'flagged', label: 'Flagged' },
  { id: 'reports', label: 'Reports' },
  { id: 'users', label: 'Users' },
  { id: 'audit', label: 'Audit Log' },
];

const AUDIT_LABELS: Record<AdminAuditAction, string> = {
  hide_report: 'HIDE REPORT',
  unhide_report: 'RESTORE REPORT',
  suspend_account: 'SUSPEND ACCOUNT',
  unsuspend_account: 'REINSTATE ACCOUNT',
  resolve_flag: 'RESOLVE FLAG',
  dismiss_flag: 'DISMISS FLAG',
};

export function AdminDashboardScreen({ navigation }: AdminDashboardScreenProps) {
  const { reports } = useReports();
  const {
    moderationFlags,
    hiddenReportIds,
    suspendedAccounts,
    auditHistory,
    isReportHidden,
    hideReport,
    unhideReport,
    isAccountSuspended,
    suspendAccount,
    unsuspendAccount,
    resolveModerationFlag,
  } = useSafety();

  const [activeTab, setActiveTab] = useState<AdminTab>('flagged');
  const [searchQuery, setSearchQuery] = useState('');
  const [registeredUsers, setRegisteredUsers] = useState<AuthUser[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const list = await authService.listRegisteredUsers();
      if (mounted) {
        setRegisteredUsers(list);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const pendingFlagsCount = useMemo(
    () =>
      moderationFlags.filter((item) => item.status === 'pending_review').length,
    [moderationFlags]
  );

  const directoryUsers = useMemo<DirectoryUser[]>(() => {
    const byKey = new Map<string, DirectoryUser>();

    for (const acc of registeredUsers) {
      const key = `id:${acc.id}`;
      byKey.set(key, {
        key,
        userId: acc.id,
        displayName: acc.fullName,
        email: acc.email,
        neighbourhood: acc.neighbourhood,
        role: acc.role,
        reportsCount: 0,
      });
    }

    for (const report of reports) {
      const key = report.reporterId
        ? `id:${report.reporterId}`
        : `name:${report.reporterName.trim().toLowerCase()}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.reportsCount += 1;
      } else {
        byKey.set(key, {
          key,
          userId: report.reporterId,
          displayName: report.reporterName,
          neighbourhood: report.neighbourhood,
          role: 'member',
          reportsCount: 1,
        });
      }
    }

    const q = searchQuery.trim().toLowerCase();
    const all = Array.from(byKey.values());
    if (!q) {
      return all;
    }

    return all.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q) ||
        u.neighbourhood.toLowerCase().includes(q)
    );
  }, [registeredUsers, reports, searchQuery]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return reports;
    }
    return reports.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.neighbourhood.toLowerCase().includes(q) ||
        r.reporterName.toLowerCase().includes(q)
    );
  }, [reports, searchQuery]);

  const filteredFlags = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return moderationFlags;
    }
    return moderationFlags.filter(
      (f) =>
        f.targetLabel.toLowerCase().includes(q) ||
        f.reason.toLowerCase().includes(q)
    );
  }, [moderationFlags, searchQuery]);

  const handleHideAndResolve = (flag: ModerationFlagRecord) => {
    if (flag.targetType === 'report') {
      hideReport(flag.targetId, flag.targetLabel, flag.reason);
    }
    resolveModerationFlag(
      flag.id,
      'resolved',
      flag.targetType === 'report'
        ? 'Report hidden and abuse flag resolved'
        : 'Flagged conversation resolved'
    );
  };

  const handleToggleSuspend = (entry: DirectoryUser) => {
    const suspended = isAccountSuspended(
      entry.userId,
      entry.displayName,
      entry.email
    );

    if (suspended) {
      const rec = suspendedAccounts.find(
        (s) =>
          s.key === entry.key ||
          s.displayName.toLowerCase() === entry.displayName.toLowerCase()
      );
      unsuspendAccount(
        rec?.key ?? entry.key,
        entry.displayName,
        entry.userId
      );
      return;
    }

    if (entry.role === 'admin') {
      Alert.alert(
        'Action Blocked',
        'Administrator accounts cannot be suspended from this screen.'
      );
      return;
    }

    Alert.alert(
      'Suspend Account',
      `Suspend ${entry.displayName}? They will not be able to log in or post new reports.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Suspend',
          style: 'destructive',
          onPress: () =>
            suspendAccount({
              userId: entry.userId,
              displayName: entry.displayName,
              email: entry.email,
              reason: 'Suspended by Findora moderation review',
            }),
        },
      ]
    );
  };

  return (
    <AdminRoleGuard onGoBack={() => navigation.goBack()}>
      <View style={styles.container}>
        <View style={styles.topStatsRow}>
          <Card variant="outlined" style={styles.statBox}>
            <Text style={[typography.sectionTitle, styles.statValue]}>
              {pendingFlagsCount}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Pending Flags
            </Text>
          </Card>
          <Card variant="outlined" style={styles.statBox}>
            <Text style={[typography.sectionTitle, styles.statValue]}>
              {hiddenReportIds.length}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>Hidden</Text>
          </Card>
          <Card variant="outlined" style={styles.statBox}>
            <Text style={[typography.sectionTitle, styles.statValue]}>
              {suspendedAccounts.length}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Suspended
            </Text>
          </Card>
          <Card variant="outlined" style={styles.statBox}>
            <Text style={[typography.sectionTitle, styles.statValue]}>
              {auditHistory.length}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Audit Events
            </Text>
          </Card>
        </View>

        {activeTab !== 'audit' ? (
          <View style={styles.searchWrapper}>
            <AppIcon name="search-outline" size="sm" color={colors.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={
                activeTab === 'users'
                  ? 'Search users by name, email, or neighbourhood...'
                  : activeTab === 'reports'
                    ? 'Search reports by title, area, or author...'
                    : 'Search flagged content...'
              }
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
            />
            {searchQuery.length > 0 ? (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                <AppIcon
                  name="close-circle"
                  size="sm"
                  color={colors.textMuted}
                />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
          style={styles.tabsScroll}
        >
          {ADMIN_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[
                  styles.tabChip,
                  active ? styles.tabActive : styles.tabInactive,
                ]}
              >
                <Text
                  style={[
                    typography.label,
                    active ? styles.tabTextActive : styles.tabTextInactive,
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {activeTab === 'flagged' ? (
          <FlatList
            data={filteredFlags}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isPending = item.status === 'pending_review';
              return (
                <Card variant="elevated" style={styles.itemCard}>
                  <View style={styles.rowBetween}>
                    <View
                      style={[
                        styles.pill,
                        isPending ? styles.pendingPill : styles.resolvedPill,
                      ]}
                    >
                      <Text
                        style={[
                          typography.caption,
                          {
                            color: isPending
                              ? colors.warningText
                              : colors.foundText,
                            fontWeight: '700',
                            fontSize: 10,
                          },
                        ]}
                      >
                        {item.targetType.toUpperCase()} ·{' '}
                        {item.status.replace('_', ' ').toUpperCase()}
                      </Text>
                    </View>
                    <Text style={[typography.caption, styles.metaText]}>
                      {formatRelativeTime(item.flaggedAt)}
                    </Text>
                  </View>

                  <Text style={[typography.cardTitle, styles.itemTitle]}>
                    {item.targetLabel}
                  </Text>
                  <Text style={[typography.body, styles.itemSub]}>
                    Reason: {item.reason}
                  </Text>

                  {item.resolutionNote ? (
                    <Text style={[typography.caption, styles.resolutionText]}>
                      Resolution: {item.resolutionNote} ({item.resolvedBy})
                    </Text>
                  ) : null}

                  {isPending ? (
                    <View style={styles.actionsRow}>
                      {item.targetType === 'report' ? (
                        <View style={styles.actionFlex}>
                          <Button
                            label="Hide & Resolve"
                            leftIcon="eye-off-outline"
                            variant="danger"
                            size="sm"
                            onPress={() => handleHideAndResolve(item)}
                          />
                        </View>
                      ) : (
                        <View style={styles.actionFlex}>
                          <Button
                            label="Resolve"
                            leftIcon="checkmark-circle-outline"
                            size="sm"
                            onPress={() =>
                              resolveModerationFlag(
                                item.id,
                                'resolved',
                                'Reviewed and resolved by moderator'
                              )
                            }
                          />
                        </View>
                      )}
                      <View style={styles.actionAuto}>
                        <Button
                          label="Dismiss"
                          variant="outline"
                          size="sm"
                          onPress={() =>
                            resolveModerationFlag(
                              item.id,
                              'dismissed',
                              'Dismissed after review'
                            )
                          }
                        />
                      </View>
                    </View>
                  ) : null}
                </Card>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                title="Moderation queue is clear"
                subtitle="No flagged content matches your search."
                iconName="shield-checkmark-outline"
              />
            }
          />
        ) : null}

        {activeTab === 'reports' ? (
          <FlatList
            data={filteredReports}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const hidden = isReportHidden(item.id);
              return (
                <Card variant="elevated" style={styles.itemCard}>
                  <View style={styles.rowBetween}>
                    <StatusBadge type={item.type} status={item.status} />
                    {hidden ? (
                      <View style={styles.hiddenBadge}>
                        <Text style={[typography.caption, styles.hiddenText]}>
                          HIDDEN FROM FEED
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={[typography.cardTitle, styles.itemTitle]}>
                    {item.title}
                  </Text>
                  <Text style={[typography.caption, styles.metaText]}>
                    By {item.reporterName} · {item.neighbourhood} ·{' '}
                    {formatRelativeTime(item.reportedAt)}
                  </Text>

                  <View style={styles.actionsRow}>
                    <View style={styles.actionAuto}>
                      <Button
                        label="Inspect"
                        variant="outline"
                        size="sm"
                        onPress={() =>
                          navigation.navigate('ReportDetail', {
                            reportId: item.id,
                          })
                        }
                      />
                    </View>
                    <View style={styles.actionFlex}>
                      <Button
                        label={hidden ? 'Restore Report' : 'Hide Report'}
                        leftIcon={hidden ? 'eye-outline' : 'eye-off-outline'}
                        variant={hidden ? 'secondary' : 'danger'}
                        size="sm"
                        onPress={() => {
                          if (hidden) {
                            unhideReport(item.id, item.title);
                          } else {
                            hideReport(
                              item.id,
                              item.title,
                              'Hidden by moderator'
                            );
                          }
                        }}
                      />
                    </View>
                  </View>
                </Card>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                title="No reports found"
                subtitle="Try a different search term."
                iconName="document-text-outline"
              />
            }
          />
        ) : null}

        {activeTab === 'users' ? (
          <FlatList
            data={directoryUsers}
            keyExtractor={(item) => item.key}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const suspended = isAccountSuspended(
                item.userId,
                item.displayName,
                item.email
              );
              return (
                <Card variant="elevated" style={styles.itemCard}>
                  <View style={styles.rowBetween}>
                    <Text style={[typography.cardTitle, styles.itemTitle]}>
                      {item.displayName}
                    </Text>
                    <View
                      style={[
                        styles.pill,
                        suspended ? styles.suspendedPill : styles.activePill,
                      ]}
                    >
                      <Text
                        style={[
                          typography.caption,
                          {
                            color: suspended
                              ? colors.errorText
                              : colors.foundText,
                            fontWeight: '700',
                            fontSize: 10,
                          },
                        ]}
                      >
                        {suspended
                          ? 'SUSPENDED'
                          : item.role.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <Text style={[typography.caption, styles.metaText]}>
                    {item.neighbourhood} · {item.reportsCount}{' '}
                    {item.reportsCount === 1 ? 'report' : 'reports'}
                    {item.email ? ` · ${item.email}` : ''}
                  </Text>

                  <Button
                    label={suspended ? 'Reinstate Account' : 'Suspend Account'}
                    leftIcon={
                      suspended ? 'checkmark-circle-outline' : 'ban-outline'
                    }
                    variant={suspended ? 'outline' : 'danger'}
                    size="sm"
                    onPress={() => handleToggleSuspend(item)}
                  />
                </Card>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                title="No matching users"
                subtitle="Search by neighbour name, email, or neighbourhood."
                iconName="people-outline"
              />
            }
          />
        ) : null}

        {activeTab === 'audit' ? (
          <FlatList
            data={auditHistory}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <Card variant="outlined" style={styles.itemCard}>
                <View style={styles.rowBetween}>
                  <View style={styles.auditBadge}>
                    <Text style={[typography.caption, styles.auditBadgeText]}>
                      {AUDIT_LABELS[item.action]}
                    </Text>
                  </View>
                  <Text style={[typography.caption, styles.metaText]}>
                    {formatRelativeTime(item.createdAt)}
                  </Text>
                </View>

                <Text style={[typography.label, styles.itemTitle]}>
                  {item.targetLabel}
                </Text>
                <Text style={[typography.body, styles.itemSub]}>
                  {item.details}
                </Text>
                <Text style={[typography.caption, styles.metaText]}>
                  Actor: {item.actorName}
                </Text>
              </Card>
            )}
            ListEmptyComponent={
              <EmptyState
                title="No audit events yet"
                subtitle="Moderation actions will be recorded here chronologically."
                iconName="list-outline"
              />
            }
          />
        ) : null}
      </View>
    </AdminRoleGuard>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topStatsRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  statBox: {
    flex: 1,
    padding: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    color: colors.primary,
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget.comfortable,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    paddingVertical: spacing.sm,
  },
  tabsScroll: {
    flexGrow: 0,
    marginTop: spacing.md,
  },
  tabsRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    paddingBottom: spacing.xs,
  },
  tabChip: {
    minHeight: touchTarget.min - 4,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabInactive: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  tabTextActive: {
    color: colors.textOnPrimary,
  },
  tabTextInactive: {
    color: colors.textSecondary,
  },
  listContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  itemCard: {
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  pendingPill: {
    backgroundColor: colors.warningBg,
    borderColor: colors.warningBorder,
  },
  resolvedPill: {
    backgroundColor: colors.foundBg,
    borderColor: colors.foundBorder,
  },
  activePill: {
    backgroundColor: colors.foundBg,
    borderColor: colors.foundBorder,
  },
  suspendedPill: {
    backgroundColor: colors.errorBg,
    borderColor: colors.errorBorder,
  },
  hiddenBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  hiddenText: {
    color: colors.errorText,
    fontWeight: '700',
    fontSize: 10,
  },
  itemTitle: {
    color: colors.textPrimary,
    flexShrink: 1,
  },
  itemSub: {
    color: colors.textSecondary,
  },
  metaText: {
    color: colors.textMuted,
  },
  resolutionText: {
    color: colors.foundText,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  actionFlex: {
    flex: 1.4,
  },
  actionAuto: {
    flex: 1,
  },
  auditBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  auditBadgeText: {
    color: colors.primaryDark,
    fontWeight: '700',
    fontSize: 10,
  },
});
