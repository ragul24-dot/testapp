import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { useReports } from '../features/reports/ReportsContext';
import { colors, radius, spacing, typography } from '../theme';

export function ProfileScreen() {
  const { reports } = useReports();

  const totalCount = reports.length;
  const openLostCount = reports.filter(
    (item) => item.type === 'lost' && item.status === 'open'
  ).length;
  const reunitedCount = reports.filter(
    (item) => item.status === 'resolved'
  ).length;

  return (
    <ScreenContainer>
      <View style={styles.content}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="compass-outline" size={30} color={colors.primary} />
          </View>
          <Text style={[typography.sectionTitle, styles.name]}>
            Oakwood Neighbourhood
          </Text>
          <Text style={[typography.body, styles.zoneSubtitle]}>
            Findora Community Lost & Found Network
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={[typography.screenTitle, styles.statValue]}>
              {totalCount}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Total Reports
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[typography.screenTitle, styles.statValue]}>
              {openLostCount}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Active Lost
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[typography.screenTitle, styles.statValue]}>
              {reunitedCount}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Reunited
            </Text>
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.xs,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  name: {
    color: colors.textPrimary,
  },
  zoneSubtitle: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statValue: {
    color: colors.primary,
  },
  statLabel: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
