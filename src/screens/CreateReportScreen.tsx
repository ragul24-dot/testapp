import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import {
  AppIcon,
  Button,
  FormField,
  SafetyBanner,
  ScreenContainer,
} from '../components';
import { REPORT_CATEGORIES } from '../constants/categories';
import { useAuth } from '../features/auth/AuthContext';
import { useReports } from '../features/reports/ReportsContext';
import { ReportCategory, ReportType } from '../features/reports/types';
import { MainTabParamList } from '../navigation/types';
import { colors, radius, spacing, touchTarget, typography } from '../theme';

type CreateReportScreenProps = BottomTabScreenProps<
  MainTabParamList,
  'CreateReport'
>;

interface FormErrors {
  title?: string;
  neighbourhood?: string;
  description?: string;
}

export function CreateReportScreen({
  navigation,
  route,
}: CreateReportScreenProps) {
  const { user } = useAuth();
  const { addReport } = useReports();

  const [type, setType] = useState<ReportType>(
    route.params?.initialType ?? 'lost'
  );

  useEffect(() => {
    if (route.params?.initialType) {
      setType(route.params.initialType);
    }
  }, [route.params?.initialType]);
  const [category, setCategory] = useState<ReportCategory>('keys');
  const [title, setTitle] = useState('');
  const [neighbourhood, setNeighbourhood] = useState(
    user?.neighbourhood ?? ''
  );
  const [locationHint, setLocationHint] = useState('');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState(user?.fullName ?? '');
  const [contactHint, setContactHint] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (title.trim().length < 5) {
      nextErrors.title = 'Enter at least 5 characters describing the item.';
    }
    if (neighbourhood.trim().length < 2) {
      nextErrors.neighbourhood = 'Enter your neighbourhood name.';
    }
    if (description.trim().length < 15) {
      nextErrors.description =
        'Add at least 15 characters so neighbours can recognize it.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) {
      return;
    }

    addReport({
      type,
      category,
      title: title.trim(),
      neighbourhood: neighbourhood.trim(),
      locationHint: locationHint.trim() || 'Exact spot shared on contact',
      description: description.trim(),
      reporterName: reporterName.trim() || 'Neighbour',
      contactHint: contactHint.trim() || 'Message via Findora',
    });

    setTitle('');
    setNeighbourhood(user?.neighbourhood ?? '');
    setLocationHint('');
    setDescription('');
    setReporterName(user?.fullName ?? '');
    setContactHint('');
    setErrors({});

    navigation.navigate('Feed');
  };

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
              New Neighbourhood Report
            </Text>
            <Text style={[typography.body, styles.subtitle]}>
              Share a clear, safe report so neighbours nearby can help.
            </Text>
          </View>

          <SafetyBanner
            title="Community Privacy Tip"
            description="Share nearby landmarks or intersections rather than exact house numbers or sensitive ID numbers."
            tone="trust"
          />

          <View style={styles.section}>
            <Text style={[typography.label, styles.sectionLabel]}>
              Report Type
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
                      {isLost ? 'I Lost Something' : 'I Found Something'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[typography.label, styles.sectionLabel]}>Category</Text>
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
          </View>

          <View style={styles.fieldsStack}>
            <FormField
              label="Item Title"
              required
              leftIcon="pricetag-outline"
              value={title}
              maxLength={80}
              showCharCount
              onChangeText={(value) => {
                setTitle(value);
                if (errors.title) {
                  setErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              placeholder="e.g. Silver house keys with blue tag"
              errorText={errors.title}
            />

            <FormField
              label="Neighbourhood"
              required
              leftIcon="map-outline"
              value={neighbourhood}
              maxLength={60}
              onChangeText={(value) => {
                setNeighbourhood(value);
                if (errors.neighbourhood) {
                  setErrors((prev) => ({ ...prev, neighbourhood: undefined }));
                }
              }}
              placeholder="e.g. Oakwood Park"
              errorText={errors.neighbourhood}
            />

            <FormField
              label="Location Hint"
              leftIcon="location-outline"
              value={locationHint}
              maxLength={100}
              onChangeText={setLocationHint}
              placeholder="e.g. Near Elm St bus shelter"
              helperText="Use a landmark, park gate, or street corner."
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
                if (errors.description) {
                  setErrors((prev) => ({ ...prev, description: undefined }));
                }
              }}
              placeholder="Distinctive marks, colour, time seen, or helpful details..."
              errorText={errors.description}
            />

            <FormField
              label="Your Name"
              leftIcon="person-outline"
              value={reporterName}
              maxLength={40}
              onChangeText={setReporterName}
              placeholder="Optional (defaults to Neighbour)"
            />

            <FormField
              label="Contact Note"
              leftIcon="chatbubble-outline"
              value={contactHint}
              maxLength={120}
              onChangeText={setContactHint}
              placeholder="e.g. Left at corner cafe / DM in Findora"
            />
          </View>

          <Button
            label="Publish Report"
            leftIcon="paper-plane-outline"
            onPress={handleSubmit}
            size="lg"
            style={styles.submitButton}
          />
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
  section: {
    gap: spacing.sm,
  },
  sectionLabel: {
    color: colors.textSecondary,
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
  fieldsStack: {
    gap: spacing.md,
  },
  submitButton: {
    marginTop: spacing.xs,
  },
});
