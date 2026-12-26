import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  Button,
  Card,
  SafetyBanner,
  ScreenContainer,
} from '../components';
import { useReports } from '../features/reports/ReportsContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type ProfileScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function ProfileScreen({ navigation }: ProfileScreenProps) {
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
        <Card variant="elevated" style={styles.profileCard}>
          <View style={styles.avatar}>
            <AppIcon name="compass-outline" size="xl" color={colors.primary} />
          </View>
          <Text style={[typography.sectionTitle, styles.name]}>
            Oakwood Neighbourhood
          </Text>
          <Text style={[typography.body, styles.zoneSubtitle]}>
            Findora Community Lost & Found Network
          </Text>
        </Card>

        <View style={styles.statsRow}>
          <Card variant="outlined" style={styles.statBox}>
            <Text style={[typography.screenTitle, styles.statValue]}>
              {totalCount}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Total Reports
            </Text>
          </Card>
          <Card variant="outlined" style={styles.statBox}>
            <Text style={[typography.screenTitle, styles.statValue]}>
              {openLostCount}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Active Lost
            </Text>
          </Card>
          <Card variant="outlined" style={styles.statBox}>
            <Text style={[typography.screenTitle, styles.statValue]}>
              {reunitedCount}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Reunited
            </Text>
          </Card>
        </View>

        <SafetyBanner
          title="Trusted Local Network"
          description="Every report prioritizes neighbour safety, approximate locations, and clear status updates."
          tone="trust"
        />

        <Button
          label="View Design System"
          leftIcon="color-palette-outline"
          variant="outline"
          onPress={() => navigation.navigate('DesignSystem')}
        />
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
