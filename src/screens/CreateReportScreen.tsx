import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import {
  AppIcon,
  Button,
  Card,
  FormField,
  SafetyBanner,
  ScreenContainer,
} from '../components';
import { REPORT_CATEGORIES } from '../constants/categories';
import { useAuth } from '../features/auth/AuthContext';
import {
  clearReportDraft,
  loadReportDraft,
  saveReportDraft,
} from '../features/reports/reportDraftStorage';
import {
  getLocalIsoDate,
  hasValidationErrors,
  ReportValidationErrors,
  validateReportInput,
} from '../features/reports/reportValidation';
import {
  ContactPreference,
  CreateReportInput,
  ReportCategory,
  ReportPrivacySettings,
  ReportType,
  TimeOfDay,
} from '../features/reports/types';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';

type CreateReportScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'CreateReport'>,
  NativeStackScreenProps<RootStackParamList>
>;

const TIME_OPTIONS: { id: TimeOfDay; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
  { id: 'night', label: 'Night' },
];

const CONTACT_OPTIONS: {
  id: ContactPreference;
  label: string;
  hint: string;
}[] = [
  {
    id: 'in_app_message',
    label: 'In-App Message',
    hint: 'Keep phone & email hidden',
  },
  {
    id: 'phone_masked',
    label: 'Phone / Text Note',
    hint: 'Share preferred number or hours',
  },
  {
    id: 'community_desk',
    label: 'Community Desk',
    hint: 'Leave updates at local shop/kiosk',
  },
];

export function CreateReportScreen({
  navigation,
  route,
}: CreateReportScreenProps) {
  const { user } = useAuth();

  const [type, setType] = useState<ReportType>(
    route.params?.initialType ?? 'lost'
  );
  const [category, setCategory] = useState<ReportCategory>('keys');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dateOccurred, setDateOccurred] = useState(getLocalIsoDate(0));
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [neighbourhood, setNeighbourhood] = useState(
    user?.neighbourhood ?? ''
  );
  const [locationHint, setLocationHint] = useState('');
  const [contactPreference, setContactPreference] =
    useState<ContactPreference>('in_app_message');
  const [contactHint, setContactHint] = useState('');
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [rewardOffered, setRewardOffered] = useState(false);
  const [rewardAmount, setRewardAmount] = useState('');
  const [privacySettings, setPrivacySettings] = useState<ReportPrivacySettings>(
    {
      hideExactAddress: true,
      showReporterName: true,
      allowPublicComments: true,
    }
  );

  const [errors, setErrors] = useState<ReportValidationErrors>({});
  const [formErrorBanner, setFormErrorBanner] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftStatusText, setDraftStatusText] = useState<string | null>(null);
  const [isDraftHydrated, setIsDraftHydrated] = useState(false);

  const buildInput = useCallback((): CreateReportInput => {
    return {
      type,
      category,
      title,
      description,
      neighbourhood,
      locationHint,
      dateOccurred,
      timeOfDay,
      reporterName: user?.fullName ?? 'Neighbour',
      contactPreference,
      contactHint,
      imageUris,
      rewardOffered,
      rewardAmount: rewardOffered ? rewardAmount : undefined,
      privacySettings,
    };
  }, [
    type,
    category,
    title,
    description,
    neighbourhood,
    locationHint,
    dateOccurred,
    timeOfDay,
    user?.fullName,
    contactPreference,
    contactHint,
    imageUris,
    rewardOffered,
    rewardAmount,
    privacySettings,
  ]);

  useEffect(() => {
    if (route.params?.initialType) {
      setType(route.params.initialType);
    }
  }, [route.params?.initialType]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await loadReportDraft(user?.id);
      if (mounted && saved) {
        setType(route.params?.initialType ?? saved.type);
        setCategory(saved.category);
        setTitle(saved.title);
        setDescription(saved.description);
        setDateOccurred(saved.dateOccurred || getLocalIsoDate(0));
        setTimeOfDay(saved.timeOfDay ?? 'morning');
        setNeighbourhood(saved.neighbourhood || user?.neighbourhood || '');
        setLocationHint(saved.locationHint);
        setContactPreference(saved.contactPreference ?? 'in_app_message');
        setContactHint(saved.contactHint);
        setImageUris(saved.imageUris ?? []);
        setRewardOffered(Boolean(saved.rewardOffered));
        setRewardAmount(saved.rewardAmount ?? '');
        setPrivacySettings(
          saved.privacySettings ?? {
            hideExactAddress: true,
            showReporterName: true,
            allowPublicComments: true,
          }
        );
        setDraftRestored(true);
      }
      if (mounted) {
        setIsDraftHydrated(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [user?.id, user?.neighbourhood, route.params?.initialType]);

  useEffect(() => {
    if (!isDraftHydrated) {
      return;
    }
    const hasContent =
      title.trim().length > 0 ||
      description.trim().length > 0 ||
      locationHint.trim().length > 0 ||
      imageUris.length > 0;

    if (!hasContent) {
      return;
    }

    const timer = setTimeout(() => {
      void saveReportDraft(
        {
          ...buildInput(),
          savedAt: new Date().toISOString(),
        },
        user?.id
      );
    }, 600);

    return () => clearTimeout(timer);
  }, [
    isDraftHydrated,
    title,
    description,
    locationHint,
    imageUris,
    buildInput,
    user?.id,
  ]);

  const handleManualSaveDraft = async () => {
    await saveReportDraft(
      {
        ...buildInput(),
        savedAt: new Date().toISOString(),
      },
      user?.id
    );
    setDraftStatusText('Progress saved! You can return anytime.');
    setTimeout(() => setDraftStatusText(null), 3000);
  };

  const handleDiscardDraft = async () => {
    await clearReportDraft(user?.id);
    setTitle('');
    setDescription('');
    setDateOccurred(getLocalIsoDate(0));
    setTimeOfDay('morning');
    setNeighbourhood(user?.neighbourhood ?? '');
    setLocationHint('');
    setContactPreference('in_app_message');
    setContactHint('');
    setImageUris([]);
    setRewardOffered(false);
    setRewardAmount('');
    setPrivacySettings({
      hideExactAddress: true,
      showReporterName: true,
      allowPublicComments: true,
    });
    setErrors({});
    setFormErrorBanner(null);
    setDraftRestored(false);
  };

  const handlePickFromLibrary = async () => {
    if (imageUris.length >= 3) {
      Alert.alert('Photo limit reached', 'You can attach up to 3 photos.');
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission needed',
        'Please allow photo library access to attach an item photo.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.75,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setImageUris((prev) => [...prev, result.assets[0].uri].slice(0, 3));
      if (errors.imageUris) {
        setErrors((prev) => ({ ...prev, imageUris: undefined }));
      }
    }
  };

  const handleTakePhoto = async () => {
    if (imageUris.length >= 3) {
      Alert.alert('Photo limit reached', 'You can attach up to 3 photos.');
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Camera permission needed',
        'Please allow camera access to take a photo of the item.'
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.75,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setImageUris((prev) => [...prev, result.assets[0].uri].slice(0, 3));
    }
  };

  const handleRemoveImage = (uriToRemove: string) => {
    setImageUris((prev) => prev.filter((uri) => uri !== uriToRemove));
  };

  const handleReviewPress = async () => {
    const input = buildInput();
    const validationErrors = validateReportInput(input);
    setErrors(validationErrors);

    if (hasValidationErrors(validationErrors)) {
      setFormErrorBanner(
        'Please fix the highlighted fields below before reviewing your report.'
      );
      return;
    }

    setFormErrorBanner(null);
    await saveReportDraft(
      { ...input, savedAt: new Date().toISOString() },
      user?.id
    );
    navigation.navigate('ReviewReport', { draft: input });
  };

  const todayIso = getLocalIsoDate(0);
  const yesterdayIso = getLocalIsoDate(-1);

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerBlock}>
            <Text style={[typography.screenTitle, styles.title]}>
              {type === 'lost' ? 'Report Lost Item' : 'Report Found Item'}
            </Text>
            <Text style={[typography.body, styles.subtitle]}>
              {type === 'lost'
                ? 'Share clear details so neighbours nearby can keep an eye out.'
                : 'Help return a found belonging safely to its owner.'}
            </Text>
          </View>

          {draftRestored ? (
            <Card variant="subtle" style={styles.draftBanner}>
              <View style={styles.draftBannerRow}>
                <AppIcon
                  name="bookmark-outline"
                  size="sm"
                  color={colors.primaryDark}
                />
                <Text style={[typography.caption, styles.draftText]}>
                  Saved draft restored. Pick up where you left off.
                </Text>
                <Pressable
                  onPress={() => {
                    void handleDiscardDraft();
                  }}
                  hitSlop={8}
                >
                  <Text style={[typography.caption, styles.discardLink]}>
                    Discard
                  </Text>
                </Pressable>
              </View>
            </Card>
          ) : null}

          {formErrorBanner ? (
            <View style={styles.errorAlert} accessibilityLiveRegion="polite">
              <AppIcon
                name="alert-circle"
                size="sm"
                color={colors.errorText}
              />
              <Text style={[typography.caption, styles.errorAlertText]}>
                {formErrorBanner}
              </Text>
            </View>
          ) : null}

          <Card variant="elevated" style={styles.sectionCard}>
            <Text style={[typography.sectionTitle, styles.cardHeading]}>
              1. Item Details
            </Text>

            <View style={styles.typeRow}>
              {(['lost', 'found'] as ReportType[]).map((option) => {
                const active = type === option;
                const isLost = option === 'lost';
                return (
                  <Pressable
                    key={option}
                    onPress={() => setType(option)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={[
                      styles.typeButton,
                      active &&
                        (isLost ? styles.lostActive : styles.foundActive),
                    ]}
                  >
                    <AppIcon
                      name={isLost ? 'alert-circle-outline' : 'sparkles-outline'}
                      size="sm"
                      color={
                        active
                          ? isLost
                            ? colors.lostText
                            : colors.foundText
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        typography.label,
                        {
                          color: active
                            ? isLost
                              ? colors.lostText
                              : colors.foundText
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {isLost ? 'Lost Item' : 'Found Item'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[typography.label, styles.fieldLabel]}>Category</Text>
            <View style={styles.categoryGrid}>
              {REPORT_CATEGORIES.map((item) => {
                const active = category === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setCategory(item.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={[
                      styles.categoryChip,
                      active && styles.categoryChipActive,
                    ]}
                  >
                    <AppIcon
                      name={item.iconName}
                      size="sm"
                      color={active ? colors.textOnPrimary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        typography.label,
                        active
                          ? styles.categoryTextActive
                          : styles.categoryText,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <FormField
              label="Item Title"
              required
              leftIcon="pricetag-outline"
              value={title}
              maxLength={80}
              showCharCount
              onChangeText={(value) => {
                setTitle(value);
                if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
              }}
              placeholder="e.g. Silver house keys with blue tag"
              errorText={errors.title}
            />

            <FormField
              label="Description"
              required
              multiline
              value={description}
              maxLength={600}
              showCharCount
              onChangeText={(value) => {
                setDescription(value);
                if (errors.description)
                  setErrors((p) => ({ ...p, description: undefined }));
              }}
              placeholder="Brand, colour, size, or unique marks that help identify the item..."
              errorText={errors.description}
            />
          </Card>

          <Card variant="elevated" style={styles.sectionCard}>
            <Text style={[typography.sectionTitle, styles.cardHeading]}>
              2. When & Approximate Location
            </Text>

            <View style={styles.quickDateRow}>
              <Pressable
                onPress={() => {
                  setDateOccurred(todayIso);
                  if (errors.dateOccurred)
                    setErrors((p) => ({ ...p, dateOccurred: undefined }));
                }}
                style={[
                  styles.smallPill,
                  dateOccurred === todayIso && styles.smallPillActive,
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    dateOccurred === todayIso
                      ? styles.smallPillTextActive
                      : styles.smallPillText,
                  ]}
                >
                  Today
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setDateOccurred(yesterdayIso);
                  if (errors.dateOccurred)
                    setErrors((p) => ({ ...p, dateOccurred: undefined }));
                }}
                style={[
                  styles.smallPill,
                  dateOccurred === yesterdayIso && styles.smallPillActive,
                ]}
              >
                <Text
                  style={[
                    typography.caption,
                    dateOccurred === yesterdayIso
                      ? styles.smallPillTextActive
                      : styles.smallPillText,
                  ]}
                >
                  Yesterday
                </Text>
              </Pressable>
            </View>

            <FormField
              label={type === 'lost' ? 'Date Lost (YYYY-MM-DD)' : 'Date Found (YYYY-MM-DD)'}
              required
              leftIcon="calendar-outline"
              value={dateOccurred}
              maxLength={10}
              onChangeText={(value) => {
                setDateOccurred(value);
                if (errors.dateOccurred)
                  setErrors((p) => ({ ...p, dateOccurred: undefined }));
              }}
              placeholder="YYYY-MM-DD"
              errorText={errors.dateOccurred}
            />

            <Text style={[typography.label, styles.fieldLabel]}>Time of Day</Text>
            <View style={styles.quickDateRow}>
              {TIME_OPTIONS.map((option) => {
                const active = timeOfDay === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => setTimeOfDay(option.id)}
                    style={[
                      styles.smallPill,
                      active && styles.smallPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption,
                        active
                          ? styles.smallPillTextActive
                          : styles.smallPillText,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <FormField
              label="Neighbourhood"
              required
              leftIcon="map-outline"
              value={neighbourhood}
              maxLength={60}
              onChangeText={(value) => {
                setNeighbourhood(value);
                if (errors.neighbourhood)
                  setErrors((p) => ({ ...p, neighbourhood: undefined }));
              }}
              placeholder="e.g. Oakwood Park"
              errorText={errors.neighbourhood}
            />

            <FormField
              label="Approximate Location"
              required
              leftIcon="location-outline"
              value={locationHint}
              maxLength={100}
              onChangeText={(value) => {
                setLocationHint(value);
                if (errors.locationHint)
                  setErrors((p) => ({ ...p, locationHint: undefined }));
              }}
              placeholder="e.g. Near Elm St bakery or north park bench"
              helperText="Use a street corner or landmark—never your exact house number."
              errorText={errors.locationHint}
            />
          </Card>

          <Card variant="elevated" style={styles.sectionCard}>
            <Text style={[typography.sectionTitle, styles.cardHeading]}>
              3. Item Photos (Optional)
            </Text>
            <Text style={[typography.caption, styles.sectionHelper]}>
              Attach up to 3 clear photos. Avoid showing ID numbers or barcodes.
            </Text>

            <View style={styles.photoActionsRow}>
              <View style={styles.photoBtnHalf}>
                <Button
                  label="Choose Photo"
                  leftIcon="images-outline"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    void handlePickFromLibrary();
                  }}
                />
              </View>
              <View style={styles.photoBtnHalf}>
                <Button
                  label="Take Photo"
                  leftIcon="camera-outline"
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    void handleTakePhoto();
                  }}
                />
              </View>
            </View>

            {imageUris.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbRow}
              >
                {imageUris.map((uri) => (
                  <View key={uri} style={styles.thumbWrap}>
                    <Image source={{ uri }} style={styles.thumbImage} />
                    <Pressable
                      onPress={() => handleRemoveImage(uri)}
                      style={styles.removePhotoBtn}
                      accessibilityRole="button"
                      accessibilityLabel="Remove photo"
                    >
                      <AppIcon
                        name="close"
                        size="xs"
                        color={colors.textOnPrimary}
                      />
                    </Pressable>
                  </View>
                ))}
              </ScrollView>
            ) : null}
          </Card>

          <Card variant="elevated" style={styles.sectionCard}>
            <Text style={[typography.sectionTitle, styles.cardHeading]}>
              4. Contact Preference & Reward
            </Text>

            <View style={styles.contactOptions}>
              {CONTACT_OPTIONS.map((option) => {
                const active = contactPreference === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => {
                      setContactPreference(option.id);
                      if (errors.contactHint)
                        setErrors((p) => ({ ...p, contactHint: undefined }));
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={[
                      styles.contactOptionCard,
                      active && styles.contactOptionActive,
                    ]}
                  >
                    <AppIcon
                      name={
                        active ? 'radio-button-on' : 'radio-button-off-outline'
                      }
                      size="sm"
                      color={active ? colors.primary : colors.textMuted}
                    />
                    <View style={styles.contactTextCol}>
                      <Text style={[typography.label, styles.contactLabel]}>
                        {option.label}
                      </Text>
                      <Text style={[typography.caption, styles.contactHint]}>
                        {option.hint}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <FormField
              label={
                contactPreference === 'in_app_message'
                  ? 'Contact Note (Optional)'
                  : 'Contact Details'
              }
              required={contactPreference !== 'in_app_message'}
              leftIcon="chatbubble-outline"
              value={contactHint}
              maxLength={120}
              onChangeText={(value) => {
                setContactHint(value);
                if (errors.contactHint)
                  setErrors((p) => ({ ...p, contactHint: undefined }));
              }}
              placeholder={
                contactPreference === 'phone_masked'
                  ? 'e.g. Text after 5 PM at (555) 014-8820'
                  : contactPreference === 'community_desk'
                    ? 'e.g. Oakwood Park security kiosk'
                    : 'e.g. Active evenings on Findora messages'
              }
              errorText={errors.contactHint}
            />

            <View style={styles.switchRow}>
              <View style={styles.switchTextCol}>
                <Text style={[typography.bodyStrong, styles.switchTitle]}>
                  Offer a Reward (Optional)
                </Text>
                <Text style={[typography.caption, styles.switchSubtitle]}>
                  Add a thank-you reward for safe return
                </Text>
              </View>
              <Switch
                value={rewardOffered}
                onValueChange={(value) => {
                  setRewardOffered(value);
                  if (!value && errors.rewardAmount) {
                    setErrors((p) => ({ ...p, rewardAmount: undefined }));
                  }
                }}
                trackColor={{ false: colors.border, true: colors.primaryLight }}
                thumbColor={rewardOffered ? colors.primary : colors.surface}
              />
            </View>

            {rewardOffered ? (
              <FormField
                label="Reward Amount or Thank-You Note"
                required
                leftIcon="gift-outline"
                value={rewardAmount}
                maxLength={40}
                onChangeText={(value) => {
                  setRewardAmount(value);
                  if (errors.rewardAmount)
                    setErrors((p) => ({ ...p, rewardAmount: undefined }));
                }}
                placeholder="e.g. $25 or coffee voucher"
                errorText={errors.rewardAmount}
              />
            ) : null}
          </Card>

          <Card variant="elevated" style={styles.sectionCard}>
            <Text style={[typography.sectionTitle, styles.cardHeading]}>
              5. Privacy Settings
            </Text>

            <View style={styles.switchRow}>
              <View style={styles.switchTextCol}>
                <Text style={[typography.bodyStrong, styles.switchTitle]}>
                  Approximate Area Only
                </Text>
                <Text style={[typography.caption, styles.switchSubtitle]}>
                  Hide exact street numbers on the public feed
                </Text>
              </View>
              <Switch
                value={privacySettings.hideExactAddress}
                onValueChange={(val) =>
                  setPrivacySettings((p) => ({ ...p, hideExactAddress: val }))
                }
                trackColor={{ false: colors.border, true: colors.primaryLight }}
                thumbColor={
                  privacySettings.hideExactAddress
                    ? colors.primary
                    : colors.surface
                }
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchTextCol}>
                <Text style={[typography.bodyStrong, styles.switchTitle]}>
                  Show My Display Name
                </Text>
                <Text style={[typography.caption, styles.switchSubtitle]}>
                  Otherwise listed as &ldquo;Verified Neighbour&rdquo;
                </Text>
              </View>
              <Switch
                value={privacySettings.showReporterName}
                onValueChange={(val) =>
                  setPrivacySettings((p) => ({ ...p, showReporterName: val }))
                }
                trackColor={{ false: colors.border, true: colors.primaryLight }}
                thumbColor={
                  privacySettings.showReporterName
                    ? colors.primary
                    : colors.surface
                }
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchTextCol}>
                <Text style={[typography.bodyStrong, styles.switchTitle]}>
                  Allow Neighbour Tips
                </Text>
                <Text style={[typography.caption, styles.switchSubtitle]}>
                  Let nearby residents reply with sighting notes
                </Text>
              </View>
              <Switch
                value={privacySettings.allowPublicComments}
                onValueChange={(val) =>
                  setPrivacySettings((p) => ({ ...p, allowPublicComments: val }))
                }
                trackColor={{ false: colors.border, true: colors.primaryLight }}
                thumbColor={
                  privacySettings.allowPublicComments
                    ? colors.primary
                    : colors.surface
                }
              />
            </View>
          </Card>

          <SafetyBanner
            title="Review Before Publishing"
            description="You can save your draft anytime or preview the exact report before it goes live."
            tone="trust"
          />

          {draftStatusText ? (
            <Text style={[typography.caption, styles.draftSavedToast]}>
              {draftStatusText}
            </Text>
          ) : null}

          <View style={styles.footerActions}>
            <View style={styles.saveCol}>
              <Button
                label="Save Draft"
                leftIcon="bookmark-outline"
                variant="outline"
                onPress={() => {
                  void handleManualSaveDraft();
                }}
              />
            </View>
            <View style={styles.reviewCol}>
              <Button
                label="Review Report"
                rightIcon="arrow-forward-outline"
                onPress={() => {
                  void handleReviewPress();
                }}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  headerBlock: {
    gap: spacing.xs,
  },
  title: {
    color: colors.textPrimary,
  },
  subtitle: {
    color: colors.textSecondary,
  },
  draftBanner: {
    padding: spacing.md,
  },
  draftBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  draftText: {
    color: colors.textSecondary,
    flex: 1,
  },
  discardLink: {
    color: colors.errorText,
    fontWeight: '700',
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.errorBg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  errorAlertText: {
    color: colors.errorText,
    flex: 1,
  },
  sectionCard: {
    gap: spacing.md,
  },
  cardHeading: {
    color: colors.textPrimary,
  },
  fieldLabel: {
    color: colors.textSecondary,
  },
  sectionHelper: {
    color: colors.textMuted,
    marginTop: -spacing.xs,
  },
  typeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeButton: {
    flex: 1,
    minHeight: touchTarget.comfortable,
    flexDirection: 'row',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lostActive: {
    backgroundColor: colors.lostBg,
    borderColor: colors.lostBorder,
  },
  foundActive: {
    backgroundColor: colors.foundBg,
    borderColor: colors.foundBorder,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    minHeight: touchTarget.min - 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryText: {
    color: colors.textSecondary,
  },
  categoryTextActive: {
    color: colors.textOnPrimary,
  },
  quickDateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  smallPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  smallPillActive: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primary,
  },
  smallPillText: {
    color: colors.textSecondary,
    fontWeight: '600',
  },
  smallPillTextActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  photoBtnHalf: {
    flex: 1,
  },
  thumbRow: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  thumbWrap: {
    position: 'relative',
  },
  thumbImage: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: radius.full,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactOptions: {
    gap: spacing.sm,
  },
  contactOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surface,
  },
  contactOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  contactTextCol: {
    flex: 1,
  },
  contactLabel: {
    color: colors.textPrimary,
  },
  contactHint: {
    color: colors.textMuted,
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
  draftSavedToast: {
    color: colors.foundText,
    textAlign: 'center',
    fontWeight: '600',
  },
  footerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  saveCol: {
    flex: 1,
  },
  reviewCol: {
    flex: 1.4,
  },
});
