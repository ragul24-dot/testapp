import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
import {
  AppIcon,
  AppIconName,
  Button,
  Card,
  FormField,
  ImageUploadSection,
  LocationPickerSection,
  SafetyBanner,
  ScreenContainer,
} from '../components';
import { REPORT_CATEGORIES } from '../constants/categories';
import { useAuth } from '../features/auth/AuthContext';
import { ReportImageAttachment } from '../features/reports/imageUploadService';
import { sanitizePublicLocationHint } from '../features/reports/locationService';
import {
  clearReportDraft,
  loadReportDraft,
  saveReportDraft,
} from '../features/reports/reportDraftStorage';
import {
  detectSensitiveInfo,
  getLocalIsoDate,
  hasValidationErrors,
  ReportValidationErrors,
  validateReportInput,
} from '../features/reports/reportValidation';
import {
  ApproxCoordinates,
  ContactPreference,
  CreateReportInput,
  LocationSource,
  ReportCategory,
  ReportPrivacySettings,
  ReportType,
  SafeStorageStatus,
  TimeOfDay,
} from '../features/reports/types';
import { analyzeSuspiciousContent } from '../features/safety/safetyService';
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
    hint: 'Share preferred texting hours or note',
  },
  {
    id: 'community_desk',
    label: 'Community Desk',
    hint: 'Coordinate through local shop or kiosk',
  },
];

const STORAGE_OPTIONS: {
  id: SafeStorageStatus;
  label: string;
  subtitle: string;
  icon: AppIconName;
}[] = [
  {
    id: 'with_finder',
    label: 'Kept safely with me',
    subtitle: 'I will hand it over after verifying the owner',
    icon: 'hand-left-outline',
  },
  {
    id: 'local_business',
    label: 'Left at local shop / cafe',
    subtitle: 'Stored with staff near where it was found',
    icon: 'storefront-outline',
  },
  {
    id: 'community_desk',
    label: 'Community / security desk',
    subtitle: 'Logged at park, library, or building desk',
    icon: 'business-outline',
  },
  {
    id: 'police_station',
    label: 'Handed to police station',
    subtitle: 'Turned in to local lost property office',
    icon: 'shield-outline',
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
  const [locationSource, setLocationSource] = useState<LocationSource>('manual');
  const [approxCoordinates, setApproxCoordinates] = useState<
    ApproxCoordinates | undefined
  >(undefined);
  const [contactPreference, setContactPreference] =
    useState<ContactPreference>('in_app_message');
  const [contactHint, setContactHint] = useState('');
  const [imageAttachments, setImageAttachments] = useState<
    ReportImageAttachment[]
  >([]);
  const [rewardOffered, setRewardOffered] = useState(false);
  const [rewardAmount, setRewardAmount] = useState('');
  const [safeStorageStatus, setSafeStorageStatus] =
    useState<SafeStorageStatus>('with_finder');
  const [pickupInstructions, setPickupInstructions] = useState('');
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

  const isFoundReport = type === 'found';
  const liveSuspicion = useMemo(
    () =>
      analyzeSuspiciousContent(
        `${title} ${description} ${pickupInstructions}`
      ),
    [title, description, pickupInstructions]
  );
  const hasUploadingImage = useMemo(
    () => imageAttachments.some((item) => item.status === 'uploading'),
    [imageAttachments]
  );

  const resolvedImageUris = useMemo(
    () =>
      imageAttachments.map((item) => item.uploadedUrl ?? item.localUri),
    [imageAttachments]
  );

  const buildInput = useCallback((): CreateReportInput => {
    return {
      type,
      category,
      title,
      description,
      neighbourhood,
      locationHint: sanitizePublicLocationHint(
        locationHint,
        privacySettings.hideExactAddress
      ) || locationHint,
      locationSource,
      approxCoordinates,
      dateOccurred,
      timeOfDay,
      reporterId: user?.id,
      reporterName: user?.fullName ?? 'Neighbour',
      contactPreference,
      contactHint,
      imageUris: resolvedImageUris,
      rewardOffered: isFoundReport ? false : rewardOffered,
      rewardAmount: !isFoundReport && rewardOffered ? rewardAmount : undefined,
      safeStorageStatus: isFoundReport ? safeStorageStatus : undefined,
      pickupInstructions: isFoundReport ? pickupInstructions : undefined,
      privacySettings: {
        ...privacySettings,
        showReporterName:
          user?.privacyPreferences?.showDisplayNamePublicly ??
          privacySettings.showReporterName,
      },
    };
  }, [
    type,
    category,
    title,
    description,
    neighbourhood,
    locationHint,
    locationSource,
    approxCoordinates,
    dateOccurred,
    timeOfDay,
    user?.id,
    user?.fullName,
    user?.privacyPreferences?.showDisplayNamePublicly,
    contactPreference,
    contactHint,
    resolvedImageUris,
    isFoundReport,
    rewardOffered,
    rewardAmount,
    safeStorageStatus,
    pickupInstructions,
    privacySettings,
  ]);

  useEffect(() => {
    if (route.params?.initialType) {
      setType(route.params.initialType);
    }
  }, [route.params?.initialType]);

  useEffect(() => {
    let mounted = true;
    setIsDraftHydrated(false);
    setDraftRestored(false);
    setErrors({});
    setFormErrorBanner(null);

    (async () => {
      const saved = await loadReportDraft(type, user?.id);
      if (mounted && saved) {
        setCategory(saved.category);
        setTitle(saved.title);
        setDescription(saved.description);
        setDateOccurred(saved.dateOccurred || getLocalIsoDate(0));
        setTimeOfDay(saved.timeOfDay ?? 'morning');
        setNeighbourhood(saved.neighbourhood || user?.neighbourhood || '');
        setLocationHint(saved.locationHint);
        setLocationSource(saved.locationSource ?? 'manual');
        setApproxCoordinates(saved.approxCoordinates);
        setContactPreference(saved.contactPreference ?? 'in_app_message');
        setContactHint(saved.contactHint);
        setImageAttachments(
          (saved.imageUris ?? []).map((uri, index) => ({
            id: `restored_${index}_${Date.now()}`,
            localUri: uri,
            uploadedUrl: uri,
            status: 'uploaded',
          }))
        );
        setRewardOffered(Boolean(saved.rewardOffered));
        setRewardAmount(saved.rewardAmount ?? '');
        setSafeStorageStatus(saved.safeStorageStatus ?? 'with_finder');
        setPickupInstructions(saved.pickupInstructions ?? '');
        setPrivacySettings(
          saved.privacySettings ?? {
            hideExactAddress: true,
            showReporterName: true,
            allowPublicComments: true,
          }
        );
        setDraftRestored(true);
      } else if (mounted) {
        setTitle('');
        setDescription('');
        setDateOccurred(getLocalIsoDate(0));
        setTimeOfDay('morning');
        setNeighbourhood(user?.neighbourhood ?? '');
        setLocationHint('');
        setLocationSource('manual');
        setApproxCoordinates(undefined);
        setContactPreference('in_app_message');
        setContactHint('');
        setImageAttachments([]);
        setRewardOffered(false);
        setRewardAmount('');
        setSafeStorageStatus('with_finder');
        setPickupInstructions('');
      }
      if (mounted) {
        setIsDraftHydrated(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [type, user?.id, user?.neighbourhood]);

  useEffect(() => {
    if (!isDraftHydrated) {
      return;
    }
    const hasContent =
      title.trim().length > 0 ||
      description.trim().length > 0 ||
      locationHint.trim().length > 0 ||
      pickupInstructions.trim().length > 0 ||
      resolvedImageUris.length > 0;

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
    pickupInstructions,
    resolvedImageUris,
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
    await clearReportDraft(type, user?.id);
    setTitle('');
    setDescription('');
    setDateOccurred(getLocalIsoDate(0));
    setTimeOfDay('morning');
    setNeighbourhood(user?.neighbourhood ?? '');
    setLocationHint('');
    setLocationSource('manual');
    setApproxCoordinates(undefined);
    setContactPreference('in_app_message');
    setContactHint('');
    setImageAttachments([]);
    setRewardOffered(false);
    setRewardAmount('');
    setSafeStorageStatus('with_finder');
    setPickupInstructions('');
    setPrivacySettings({
      hideExactAddress: true,
      showReporterName: true,
      allowPublicComments: true,
    });
    setErrors({});
    setFormErrorBanner(null);
    setDraftRestored(false);
  };

  const handleReviewPress = async () => {
    if (hasUploadingImage) {
      setFormErrorBanner('Please wait for photo uploads to finish.');
      return;
    }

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
              {isFoundReport ? 'Report Found Item' : 'Report Lost Item'}
            </Text>
            <Text style={[typography.body, styles.subtitle]}>
              {isFoundReport
                ? 'Help return a found item safely while keeping personal details protected.'
                : 'Share clear details so neighbours nearby can keep an eye out.'}
            </Text>
          </View>

          {isFoundReport ? (
            <SafetyBanner
              title="Protect Sensitive Information"
              description="Never post card digits, ID numbers, PINs, emails, or photos of barcodes/IDs. Keep one unique detail private so the owner can verify ownership."
              tone="warning"
              iconName="lock-closed-outline"
            />
          ) : null}

          {draftRestored ? (
            <Card variant="subtle" style={styles.draftBanner}>
              <View style={styles.draftBannerRow}>
                <AppIcon
                  name="bookmark-outline"
                  size="sm"
                  color={colors.primaryDark}
                />
                <Text style={[typography.caption, styles.draftText]}>
                  Saved {type} draft restored. Pick up where you left off.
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
            <View
              style={styles.errorAlert}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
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
            <Text
              accessibilityRole="header"
              style={[typography.sectionTitle, styles.cardHeading]}
            >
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
                    accessibilityLabel={isLost ? 'Lost Item' : 'Found Item'}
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
                    accessibilityLabel={item.label}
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
                const sensitive = detectSensitiveInfo(value);
                setErrors((p) => ({ ...p, title: sensitive }));
              }}
              placeholder={
                isFoundReport
                  ? 'e.g. Set of house keys with green tag'
                  : 'e.g. Silver house keys with blue tag'
              }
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
                const sensitive = detectSensitiveInfo(value);
                setErrors((p) => ({ ...p, description: sensitive }));
              }}
              placeholder={
                isFoundReport
                  ? 'Describe general colour/type—hold back 1 detail (e.g. name or engraving) for verification.'
                  : 'Brand, colour, size, or unique marks that help identify the item...'
              }
              errorText={errors.description}
            />
          </Card>

          <Card variant="elevated" style={styles.sectionCard}>
            <Text
              accessibilityRole="header"
              style={[typography.sectionTitle, styles.cardHeading]}
            >
              {isFoundReport
                ? '2. Date & Location Found'
                : '2. When & Approximate Location'}
            </Text>

            <View style={styles.quickDateRow}>
              <Pressable
                onPress={() => {
                  setDateOccurred(todayIso);
                  if (errors.dateOccurred)
                    setErrors((p) => ({ ...p, dateOccurred: undefined }));
                }}
                accessibilityRole="radio"
                accessibilityLabel="Today"
                accessibilityState={{ checked: dateOccurred === todayIso }}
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
              label={
                isFoundReport
                  ? 'Date Found (YYYY-MM-DD)'
                  : 'Date Lost (YYYY-MM-DD)'
              }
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

            <LocationPickerSection
              neighbourhood={neighbourhood}
              locationHint={locationHint}
              locationLabel={isFoundReport ? 'Location Found' : 'Approximate Location'}
              locationSource={locationSource}
              approxCoordinates={approxCoordinates}
              hideExactAddress={privacySettings.hideExactAddress}
              neighbourhoodError={errors.neighbourhood}
              locationHintError={errors.locationHint}
              onChangeNeighbourhood={(value) => {
                setNeighbourhood(value);
                setLocationSource('manual');
                if (errors.neighbourhood)
                  setErrors((p) => ({ ...p, neighbourhood: undefined }));
              }}
              onChangeLocationHint={(value) => {
                setLocationHint(value);
                setLocationSource('manual');
                const sensitive = detectSensitiveInfo(value);
                setErrors((p) => ({ ...p, locationHint: sensitive }));
              }}
              onLocationResolved={(payload) => {
                setNeighbourhood(payload.neighbourhood);
                setLocationHint(payload.locationHint);
                setLocationSource(payload.locationSource);
                setApproxCoordinates(payload.approxCoordinates);
                setErrors((p) => ({
                  ...p,
                  neighbourhood: undefined,
                  locationHint: undefined,
                }));
              }}
            />
          </Card>

          <Card variant="elevated" style={styles.sectionCard}>
            <Text style={[typography.sectionTitle, styles.cardHeading]}>
              3. Item Photos (Optional)
            </Text>
            <ImageUploadSection
              attachments={imageAttachments}
              onChange={setImageAttachments}
              helperText={
                isFoundReport
                  ? 'Cover or blur any card numbers, addresses, or ID photos before uploading. Tap a photo to preview, replace, or delete.'
                  : 'Attach up to 3 clear photos. Tap any thumbnail to preview, replace, or delete.'
              }
              errorText={errors.imageUris}
            />
          </Card>

          {isFoundReport ? (
            <Card variant="elevated" style={styles.sectionCard}>
              <Text style={[typography.sectionTitle, styles.cardHeading]}>
                4. Safe Storage & Pickup Instructions
              </Text>

              <Text style={[typography.label, styles.fieldLabel]}>
                Safe Storage Status
              </Text>
              <View style={styles.contactOptions}>
                {STORAGE_OPTIONS.map((option) => {
                  const active = safeStorageStatus === option.id;
                  return (
                    <Pressable
                      key={option.id}
                      onPress={() => setSafeStorageStatus(option.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      style={[
                        styles.contactOptionCard,
                        active && styles.contactOptionActive,
                      ]}
                    >
                      <AppIcon
                        name={option.icon}
                        size="sm"
                        color={active ? colors.primary : colors.textMuted}
                      />
                      <View style={styles.contactTextCol}>
                        <Text style={[typography.label, styles.contactLabel]}>
                          {option.label}
                        </Text>
                        <Text style={[typography.caption, styles.contactHint]}>
                          {option.subtitle}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              <FormField
                label="Pickup Instructions"
                required
                multiline
                value={pickupInstructions}
                maxLength={300}
                showCharCount
                onChangeText={(value) => {
                  setPickupInstructions(value);
                  const sensitive = detectSensitiveInfo(value);
                  setErrors((p) => ({ ...p, pickupInstructions: sensitive }));
                }}
                placeholder="e.g. Meet at Central Library lobby after 5 PM; please confirm the keychain initials."
                helperText="Include public meetup spot, available hours, and how the owner can verify ownership."
                errorText={errors.pickupInstructions}
              />
            </Card>
          ) : null}

          <Card variant="elevated" style={styles.sectionCard}>
            <Text style={[typography.sectionTitle, styles.cardHeading]}>
              {isFoundReport
                ? '5. Preferred Contact Method'
                : '4. Contact Preference & Reward'}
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
                    accessibilityLabel={option.label}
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
                  ? 'e.g. Text after 5 PM via masked relay'
                  : contactPreference === 'community_desk'
                    ? 'e.g. Oakwood Park security kiosk'
                    : 'e.g. Active evenings on Findora messages'
              }
              errorText={errors.contactHint}
            />

            {!isFoundReport ? (
              <>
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
                    trackColor={{
                      false: colors.border,
                      true: colors.primaryLight,
                    }}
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
              </>
            ) : null}
          </Card>

          <Card variant="elevated" style={styles.sectionCard}>
            <Text style={[typography.sectionTitle, styles.cardHeading]}>
              {isFoundReport ? '6. Privacy Settings' : '5. Privacy Settings'}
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
                onValueChange={(val) => {
                  if (!val) {
                    Alert.alert(
                      'Expose Exact Location Note?',
                      'Disabling "Approximate Area Only" may display specific street numbers you typed publicly. Keep approximate area protected unless strictly needed.',
                      [
                        { text: 'Keep Protected', style: 'cancel' },
                        {
                          text: 'Allow Exact Text',
                          style: 'destructive',
                          onPress: () =>
                            setPrivacySettings((p) => ({
                              ...p,
                              hideExactAddress: false,
                            })),
                        },
                      ]
                    );
                    return;
                  }
                  setPrivacySettings((p) => ({ ...p, hideExactAddress: true }));
                }}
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

          {liveSuspicion.level !== 'none' ? (
            <SafetyBanner
              title="Suspicious Content Warning"
              description={liveSuspicion.warnings[0]}
              tone="warning"
              iconName="warning-outline"
            />
          ) : null}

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
                label={hasUploadingImage ? 'Uploading Photo...' : 'Review Report'}
                rightIcon="arrow-forward-outline"
                loading={hasUploadingImage}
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
