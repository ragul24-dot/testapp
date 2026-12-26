import React, { useMemo } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  AppIconName,
  Button,
  Card,
  SafetyBanner,
  ScreenContainer,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { pickImageFromGallery } from '../features/reports/imageUploadService';
import { useReports } from '../features/reports/ReportsContext';
import { isReportOwnedByUser } from '../features/reports/statusWorkflow';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type ProfileScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

function getInitials(name?: string): string {
  const parts = (name ?? '').trim().split(/\s+/);
  if (!parts[0]) {
    return 'FN';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ProfileScreen({ navigation }: ProfileScreenProps) {
  const { user, updateProfile, logout, replayOnboarding, isAuthenticating } =
    useAuth();
  const { reports, savedReportIds } = useReports();

  const { createdCount, recoveriesCount } = useMemo(() => {
    const created = reports.filter((report) =>
      isReportOwnedByUser(report, user?.id, user?.fullName)
    );

    return {
      createdCount: created.length,
      recoveriesCount: created.filter((item) => item.status === 'recovered')
        .length,
    };
  }, [reports, user?.id, user?.fullName]);

  const savedCount = savedReportIds.length;

  const handleChangeAvatar = async () => {
    const result = await pickImageFromGallery();
    if (result.error) {
      Alert.alert('Profile Photo', result.error);
      return;
    }
    if (!result.cancelled && result.asset?.uri) {
      await updateProfile({ profileImageUri: result.asset.uri });
    }
  };

  const menuItems: {
    title: string;
    subtitle: string;
    icon: AppIconName;
    onPress: () => void;
  }[] = [
    {
      title: 'My Reports & Recoveries',
      subtitle: `${createdCount} created · ${recoveriesCount} reunited`,
      icon: 'document-text-outline',
      onPress: () =>
        navigation.navigate('MyReports', { initialFilter: 'all' }),
    },
    {
      title: 'Saved Reports',
      subtitle: `${savedCount} bookmarked neighbourhood ${savedCount === 1 ? 'post' : 'posts'}`,
      icon: 'bookmark-outline',
      onPress: () => navigation.navigate('SavedReports'),
    },
    {
      title: 'Smart Match Suggestions',
      subtitle: 'Review possible Lost & Found item matches nearby',
      icon: 'sparkles-outline',
      onPress: () => navigation.navigate('Matches'),
    },
    {
      title: 'Notifications & Alerts',
      subtitle: 'Message, match, saved & status alert preferences',
      icon: 'notifications-outline',
      onPress: () => navigation.navigate('Notifications'),
    },
    {
      title: 'Account & Privacy Settings',
      subtitle: 'Display name, neighbourhood, photo & contact consent',
      icon: 'settings-outline',
      onPress: () => navigation.navigate('AccountSettings'),
    },
    {
      title: 'Trust & Safety Center',
      subtitle: 'Safe meetup guide, blocked users & moderation flags',
      icon: 'shield-checkmark-outline',
      onPress: () => navigation.navigate('SafetyCenter'),
    },
    ...(user?.role === 'admin'
      ? [
          {
            title: 'Admin & Moderation',
            subtitle: 'Review flags, hide reports, suspend accounts & audit log',
            icon: 'shield-outline' as AppIconName,
            onPress: () => navigation.navigate('AdminDashboard'),
          },
        ]
      : []),
  ];

  const hasConsent =
    user?.privacyPreferences?.shareEmailWithMatches ||
    user?.privacyPreferences?.sharePhoneWithMatches;

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Card variant="elevated" style={styles.profileCard}>
          <Pressable
            onPress={() => {
              void handleChangeAvatar();
            }}
            accessibilityRole="button"
            accessibilityLabel="Update profile photo"
            style={styles.avatarContainer}
          >
            {user?.profileImageUri ? (
              <Image
                source={{ uri: user.profileImageUri }}
                style={styles.avatarImage}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={[typography.screenTitle, styles.initialsText]}>
                  {getInitials(user?.fullName)}
                </Text>
              </View>
            )}
            <View style={styles.editAvatarBadge}>
              <AppIcon
                name="camera"
                size="xs"
                color={colors.textOnPrimary}
              />
            </View>
          </Pressable>

          <Text style={[typography.screenTitle, styles.name]}>
            {user?.fullName ?? 'Neighbour'}
          </Text>

          <View style={styles.badgesRow}>
            <View
              style={[
                styles.verificationPill,
                user?.isVerified ? styles.verifiedPill : styles.unverifiedPill,
              ]}
            >
              <AppIcon
                name={
                  user?.isVerified
                    ? 'shield-checkmark'
                    : 'alert-circle-outline'
                }
                size="xs"
                color={user?.isVerified ? colors.foundText : colors.warningText}
              />
              <Text
                style={[
                  typography.caption,
                  {
                    color: user?.isVerified
                      ? colors.foundText
                      : colors.warningText,
                    fontWeight: '700',
                  },
                ]}
              >
                {user?.isVerified ? 'Verified Neighbour' : 'Unverified'}
              </Text>
            </View>

            <View style={styles.zonePill}>
              <AppIcon
                name="location-outline"
                size="xs"
                color={colors.primaryDark}
              />
              <Text style={[typography.caption, styles.zoneText]}>
                {user?.neighbourhood ?? 'Oakwood Park'}
              </Text>
            </View>
          </View>

          <Text style={[typography.caption, styles.privacySubtext]}>
            {hasConsent
              ? 'Contact sharing enabled only for approved matches'
              : 'Private email & phone hidden from public view by default'}
          </Text>
        </Card>

        <View style={styles.statsRow}>
          <Card
            variant="outlined"
            onPress={() =>
              navigation.navigate('MyReports', { initialFilter: 'all' })
            }
            accessibilityLabel={`${createdCount} reports created`}
            style={styles.statBox}
          >
            <Text style={[typography.screenTitle, styles.statValue]}>
              {createdCount}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Reports Created
            </Text>
          </Card>

          <Card
            variant="outlined"
            onPress={() =>
              navigation.navigate('MyReports', { initialFilter: 'recovered' })
            }
            accessibilityLabel={`${recoveriesCount} successful recoveries`}
            style={styles.statBox}
          >
            <Text style={[typography.screenTitle, styles.statValue]}>
              {recoveriesCount}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Recoveries
            </Text>
          </Card>

          <Card
            variant="outlined"
            onPress={() => navigation.navigate('SavedReports')}
            accessibilityLabel={`${savedCount} saved reports`}
            style={styles.statBox}
          >
            <Text style={[typography.screenTitle, styles.statValue]}>
              {savedCount}
            </Text>
            <Text style={[typography.caption, styles.statLabel]}>
              Saved Reports
            </Text>
          </Card>
        </View>

        <View style={styles.menuList}>
          {menuItems.map((item) => (
            <Card
              key={item.title}
              variant="elevated"
              onPress={item.onPress}
              style={styles.menuCard}
            >
              <View style={styles.menuRow}>
                <View style={styles.menuIconWrap}>
                  <AppIcon
                    name={item.icon}
                    size="md"
                    color={colors.primaryDark}
                  />
                </View>
                <View style={styles.menuTextCol}>
                  <Text style={[typography.cardTitle, styles.menuTitle]}>
                    {item.title}
                  </Text>
                  <Text style={[typography.caption, styles.menuSubtitle]}>
                    {item.subtitle}
                  </Text>
                </View>
                <AppIcon
                  name="chevron-forward"
                  size="sm"
                  color={colors.textMuted}
                />
              </View>
            </Card>
          ))}
        </View>

        <SafetyBanner
          title="Contact Privacy Protected"
          description="Your email and phone number are never exposed to other users unless you grant explicit consent in Account Settings."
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
    gap: spacing.sm,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: spacing.xs,
  },
  avatarImage: {
    width: 84,
    height: 84,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.primaryLight,
  },
  avatarPlaceholder: {
    width: 84,
    height: 84,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    color: colors.primaryDark,
  },
  editAvatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    color: colors.textPrimary,
    textAlign: 'center',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  verificationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  verifiedPill: {
    backgroundColor: colors.foundBg,
    borderColor: colors.foundBorder,
  },
  unverifiedPill: {
    backgroundColor: colors.warningBg,
    borderColor: colors.warningBorder,
  },
  zonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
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
  privacySubtext: {
    color: colors.textMuted,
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
  menuList: {
    gap: spacing.sm,
  },
  menuCard: {
    padding: spacing.md,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  menuIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextCol: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    color: colors.textPrimary,
  },
  menuSubtitle: {
    color: colors.textMuted,
  },
});
