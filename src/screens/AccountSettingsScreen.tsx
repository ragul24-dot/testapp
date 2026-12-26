import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppIcon,
  Button,
  Card,
  FormField,
  SafetyBanner,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { DEFAULT_USER_PRIVACY } from '../features/auth/types';
import {
  validateFullName,
  validateNeighbourhood,
} from '../features/auth/validation';
import { pickImageFromGallery } from '../features/reports/imageUploadService';
import { RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type AccountSettingsScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'AccountSettings'
>;

function maskEmail(email?: string): string {
  if (!email) {
    return 'Private';
  }
  const [local, domain] = email.split('@');
  if (!local || !domain) {
    return 'Private';
  }
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export function AccountSettingsScreen({
  navigation,
}: AccountSettingsScreenProps) {
  const { user, updateProfile, isAuthenticating, logout } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [neighbourhood, setNeighbourhood] = useState(user?.neighbourhood ?? '');
  const [profileImageUri, setProfileImageUri] = useState<string | undefined>(
    user?.profileImageUri
  );
  const [privacyPrefs, setPrivacyPrefs] = useState(
    user?.privacyPreferences ?? DEFAULT_USER_PRIVACY
  );

  const [nameError, setNameError] = useState<string | undefined>();
  const [zoneError, setZoneError] = useState<string | undefined>();
  const [savedBanner, setSavedBanner] = useState(false);

  const handlePickPhoto = async () => {
    const result = await pickImageFromGallery();
    if (result.error) {
      Alert.alert('Photo Selection', result.error);
      return;
    }
    if (!result.cancelled && result.asset?.uri) {
      setProfileImageUri(result.asset.uri);
      setSavedBanner(false);
    }
  };

  const handleSave = async () => {
    const nextNameErr = validateFullName(fullName);
    const nextZoneErr = validateNeighbourhood(neighbourhood);
    setNameError(nextNameErr);
    setZoneError(nextZoneErr);

    if (nextNameErr || nextZoneErr) {
      return;
    }

    const ok = await updateProfile({
      fullName,
      neighbourhood,
      profileImageUri: profileImageUri ?? null,
      privacyPreferences: privacyPrefs,
    });

    if (ok) {
      setSavedBanner(true);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {savedBanner ? (
          <SafetyBanner
            title="Settings Saved"
            description="Your profile and contact consent preferences have been updated."
            tone="trust"
            iconName="checkmark-circle-outline"
          />
        ) : null}

        <Card variant="elevated" style={styles.card}>
          <Text style={[typography.sectionTitle, styles.cardTitle]}>
            Profile Photo & Identity
          </Text>

          <View style={styles.avatarRow}>
            {profileImageUri ? (
              <Image
                source={{ uri: profileImageUri }}
                style={styles.avatarImage}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <AppIcon name="person-outline" size="lg" color={colors.primary} />
              </View>
            )}
            <View style={styles.avatarButtons}>
              <Button
                label="Change Photo"
                leftIcon="images-outline"
                variant="outline"
                size="sm"
                onPress={() => {
                  void handlePickPhoto();
                }}
              />
              {profileImageUri ? (
                <Button
                  label="Remove Photo"
                  variant="ghost"
                  size="sm"
                  onPress={() => {
                    setProfileImageUri(undefined);
                    setSavedBanner(false);
                  }}
                />
              ) : null}
            </View>
          </View>

          <FormField
            label="Display Name"
            required
            leftIcon="person-outline"
            value={fullName}
            maxLength={50}
            onChangeText={(value) => {
              setFullName(value);
              if (nameError) setNameError(undefined);
              setSavedBanner(false);
            }}
            errorText={nameError}
          />

          <FormField
            label="Default Neighbourhood"
            required
            leftIcon="location-outline"
            value={neighbourhood}
            maxLength={60}
            onChangeText={(value) => {
              setNeighbourhood(value);
              if (zoneError) setZoneError(undefined);
              setSavedBanner(false);
            }}
            errorText={zoneError}
          />
        </Card>

        <Card variant="elevated" style={styles.card}>
          <Text style={[typography.sectionTitle, styles.cardTitle]}>
            Verification & Private Contact
          </Text>

          <View style={styles.verifiedRow}>
            <AppIcon
              name={
                user?.isVerified
                  ? 'shield-checkmark'
                  : 'alert-circle-outline'
              }
              size="md"
              color={user?.isVerified ? colors.foundText : colors.warningText}
            />
            <View style={styles.verifiedCol}>
              <Text style={[typography.bodyStrong, styles.verifiedLabel]}>
                {user?.isVerified
                  ? 'Verified Findora Account'
                  : 'Verification Pending'}
              </Text>
              <Text style={[typography.caption, styles.verifiedSub]}>
                Account email: {maskEmail(user?.email)} (kept private by default)
              </Text>
            </View>
          </View>
        </Card>

        <Card variant="elevated" style={styles.card}>
          <Text style={[typography.sectionTitle, styles.cardTitle]}>
            Contact Consent & Privacy
          </Text>
          <Text style={[typography.caption, styles.consentIntro]}>
            Private contact details are never exposed to neighbours unless you
            explicitly turn consent on below.
          </Text>

          <View style={styles.switchRow}>
            <View style={styles.switchTextCol}>
              <Text style={[typography.bodyStrong, styles.switchTitle]}>
                Share Email with Approved Matches
              </Text>
              <Text style={[typography.caption, styles.switchSubtitle]}>
                Off by default; only share after you confirm an owner/finder
              </Text>
            </View>
            <Switch
              value={privacyPrefs.shareEmailWithMatches}
              onValueChange={(val) => {
                if (val) {
                  Alert.alert(
                    'Confirm Email Sharing Consent',
                    'Allow your email address to be shared only after you explicitly approve a Lost/Found match?',
                    [
                      { text: 'Keep Private', style: 'cancel' },
                      {
                        text: 'Enable Consent',
                        onPress: () => {
                          setPrivacyPrefs((p) => ({
                            ...p,
                            shareEmailWithMatches: true,
                          }));
                          setSavedBanner(false);
                        },
                      },
                    ]
                  );
                  return;
                }
                setPrivacyPrefs((p) => ({ ...p, shareEmailWithMatches: false }));
                setSavedBanner(false);
              }}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={
                privacyPrefs.shareEmailWithMatches
                  ? colors.primary
                  : colors.surface
              }
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextCol}>
              <Text style={[typography.bodyStrong, styles.switchTitle]}>
                Share Phone Only with Consent
              </Text>
              <Text style={[typography.caption, styles.switchSubtitle]}>
                Keep phone number hidden unless explicitly approved per match
              </Text>
            </View>
            <Switch
              value={privacyPrefs.sharePhoneWithMatches}
              onValueChange={(val) => {
                if (val) {
                  Alert.alert(
                    'Confirm Phone Sharing Consent',
                    'Only share your phone number when you explicitly approve a match. Keep disabled if you prefer Findora in-app chat.',
                    [
                      { text: 'Keep Hidden', style: 'cancel' },
                      {
                        text: 'Enable Consent',
                        onPress: () => {
                          setPrivacyPrefs((p) => ({
                            ...p,
                            sharePhoneWithMatches: true,
                          }));
                          setSavedBanner(false);
                        },
                      },
                    ]
                  );
                  return;
                }
                setPrivacyPrefs((p) => ({ ...p, sharePhoneWithMatches: false }));
                setSavedBanner(false);
              }}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={
                privacyPrefs.sharePhoneWithMatches
                  ? colors.primary
                  : colors.surface
              }
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextCol}>
              <Text style={[typography.bodyStrong, styles.switchTitle]}>
                Show Display Name Publicly
              </Text>
              <Text style={[typography.caption, styles.switchSubtitle]}>
                When off, reports display &ldquo;Verified Neighbour&rdquo;
              </Text>
            </View>
            <Switch
              value={privacyPrefs.showDisplayNamePublicly}
              onValueChange={(val) => {
                setPrivacyPrefs((p) => ({ ...p, showDisplayNamePublicly: val }));
                setSavedBanner(false);
              }}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={
                privacyPrefs.showDisplayNamePublicly
                  ? colors.primary
                  : colors.surface
              }
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextCol}>
              <Text style={[typography.bodyStrong, styles.switchTitle]}>
                Nearby Neighbourhood Alerts
              </Text>
              <Text style={[typography.caption, styles.switchSubtitle]}>
                Receive alerts for lost & found items in your zone
              </Text>
            </View>
            <Switch
              value={privacyPrefs.nearbyAlertsEnabled}
              onValueChange={(val) => {
                setPrivacyPrefs((p) => ({ ...p, nearbyAlertsEnabled: val }));
                setSavedBanner(false);
              }}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={
                privacyPrefs.nearbyAlertsEnabled
                  ? colors.primary
                  : colors.surface
              }
            />
          </View>
        </Card>

        <Button
          label="Save Account Settings"
          leftIcon="checkmark-circle-outline"
          loading={isAuthenticating}
          onPress={() => {
            void handleSave();
          }}
        />

        <Button
          label="Design System Preview"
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  card: {
    gap: spacing.md,
  },
  cardTitle: {
    color: colors.textPrimary,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarImage: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.primaryLight,
  },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarButtons: {
    flex: 1,
    gap: spacing.xs,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  verifiedCol: {
    flex: 1,
    gap: 2,
  },
  verifiedLabel: {
    color: colors.primaryDark,
  },
  verifiedSub: {
    color: colors.textSecondary,
  },
  consentIntro: {
    color: colors.textMuted,
    marginTop: -spacing.xs,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  switchTextCol: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    color: colors.textPrimary,
  },
  switchSubtitle: {
    color: colors.textMuted,
  },
});
