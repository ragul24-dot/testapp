import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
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
import { useAuth } from '../features/auth/AuthContext';
import { useReports } from '../features/reports/ReportsContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type ProfileScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function ProfileScreen({ navigation }: ProfileScreenProps) {
  const { user, logout, replayOnboarding, isAuthenticating } = useAuth();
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
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Card variant="elevated" style={styles.profileCard}>
          <View style={styles.avatar}>
            <AppIcon name="compass-outline" size="xl" color={colors.primary} />
          </View>
          <Text style={[typography.sectionTitle, styles.name]}>
            {user?.fullName ?? 'Neighbour'}
          </Text>
          <Text style={[typography.body, styles.email]}>
            {user?.email ?? ''}
          </Text>
          <View style={styles.zonePill}>
            <AppIcon name="location-outline" size="xs" color={colors.primaryDark} />
            <Text style={[typography.caption, styles.zoneText]}>
              {user?.neighbourhood ?? 'Oakwood Neighbourhood'}
            </Text>
          </View>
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
          title="Secure Session Active"
          description="Your Findora session is encrypted on-device. Log out anytime when switching devices."
          tone="trust"
        />

        <Button
          label="Replay Onboarding Tour"
          leftIcon="compass-outline"
          variant="secondary"
          onPress={() => {
            void replayOnboarding();
          }}
        />

        <Button
          label="View Design System"
          leftIcon="color-palette-outline"
          variant="outline"
          onPress={() => navigation.navigate('DesignSystem')}
        />

        <Button
          label="Log Out"
          leftIcon="log-out-outline"
          variant="danger"
          loading={isAuthenticating}
          onPress={() => {
            void logout();
          }}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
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
  email: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  zonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  zoneText: {
    color: colors.primaryDark,
    fontWeight: '600',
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
