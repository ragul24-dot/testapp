import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppIcon,
  AppIconName,
  Button,
  Card,
  FormField,
  SafetyBanner,
  ScreenContainer,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { validateNeighbourhood } from '../features/auth/validation';
import { colors, radius, spacing, typography } from '../theme';

interface OnboardingStep {
  title: string;
  description: string;
  icon: AppIconName;
  highlight: string;
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    title: 'Report Lost & Found Fast',
    description:
      'Post clear descriptions and landmarks in seconds so neighbours walking nearby can spot missing pets, keys, or wallets.',
    icon: 'megaphone-outline',
    highlight: 'Mobile-first posting designed for quick updates on the go.',
  },
  {
    title: 'Built Around Neighbourhood Safety',
    description:
      'Findora uses approximate landmarks instead of exact home street numbers and encourages public meetup spots.',
    icon: 'shield-checkmark-outline',
    highlight: 'Privacy-first design keeps personal addresses protected.',
  },
  {
    title: 'Confirm Your Home Zone',
    description:
      'Set your default neighbourhood so your feed stays focused on the streets and parks closest to you.',
    icon: 'compass-outline',
    highlight: 'You can update your neighbourhood anytime from your profile.',
  },
];

export function OnboardingScreen() {
  const { user, completeOnboarding, isAuthenticating } = useAuth();
  const [stepIndex, setStepIndex] = useState(0);
  const [neighbourhood, setNeighbourhood] = useState(
    user?.neighbourhood ?? ''
  );
  const [neighbourhoodError, setNeighbourhoodError] = useState<
    string | undefined
  >();

  const currentStep = ONBOARDING_STEPS[stepIndex];
  const isLastStep = stepIndex === ONBOARDING_STEPS.length - 1;

  const handleFinish = async () => {
    const error = validateNeighbourhood(neighbourhood);
    if (error) {
      setNeighbourhoodError(error);
      return;
    }
    await completeOnboarding(neighbourhood);
  };

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Text style={[typography.label, styles.stepCounter]}>
            Step {stepIndex + 1} of {ONBOARDING_STEPS.length}
          </Text>
          {!isLastStep ? (
            <Button
              label="Skip"
              variant="ghost"
              size="sm"
              fullWidth={false}
              onPress={() => setStepIndex(ONBOARDING_STEPS.length - 1)}
            />
          ) : null}
        </View>

        <View style={styles.dotsRow}>
          {ONBOARDING_STEPS.map((step, index) => (
            <View
              key={step.title}
              style={[
                styles.dot,
                index === stepIndex ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>

        <Card variant="elevated" style={styles.heroCard}>
          <View style={styles.iconCircle}>
            <AppIcon
              name={currentStep.icon}
              size="xl"
              color={colors.primary}
            />
          </View>

          <Text style={[typography.screenTitle, styles.heroTitle]}>
            {currentStep.title}
          </Text>
          <Text style={[typography.body, styles.heroDescription]}>
            {currentStep.description}
          </Text>

          <SafetyBanner
            title={`Welcome, ${user?.fullName ?? 'Neighbour'}`}
            description={currentStep.highlight}
            tone="trust"
          />

          {isLastStep ? (
            <View style={styles.zoneInput}>
              <FormField
                label="Default Neighbourhood"
                required
                leftIcon="location-outline"
                value={neighbourhood}
                maxLength={60}
                onChangeText={(value) => {
                  setNeighbourhood(value);
                  if (neighbourhoodError) setNeighbourhoodError(undefined);
                }}
                placeholder="e.g. Oakwood Park"
                errorText={neighbourhoodError}
              />
            </View>
          ) : null}
        </Card>

        <View style={styles.actionsRow}>
          {stepIndex > 0 ? (
            <View style={styles.actionHalf}>
              <Button
                label="Back"
                variant="outline"
                onPress={() => setStepIndex((prev) => prev - 1)}
              />
            </View>
          ) : null}

          <View style={styles.actionFlex}>
            {isLastStep ? (
              <Button
                label="Enter Findora"
                rightIcon="arrow-forward-outline"
                loading={isAuthenticating}
                onPress={handleFinish}
              />
            ) : (
              <Button
                label="Next"
                rightIcon="arrow-forward-outline"
                onPress={() => setStepIndex((prev) => prev + 1)}
              />
            )}
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: spacing.lg,
    gap: spacing.lg,
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 44,
  },
  stepCounter: {
    color: colors.textMuted,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  dot: {
    height: 8,
    borderRadius: radius.full,
  },
  dotActive: {
    width: 28,
    backgroundColor: colors.primary,
  },
  dotInactive: {
    width: 8,
    backgroundColor: colors.border,
  },
  heroCard: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  heroTitle: {
    color: colors.textPrimary,
    textAlign: 'center',
  },
  heroDescription: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  zoneInput: {
    marginTop: spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionHalf: {
    flex: 1,
  },
  actionFlex: {
    flex: 2,
  },
});
