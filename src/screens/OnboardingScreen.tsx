import React, { useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  AppIcon,
  Button,
  Card,
  SafetyBanner,
  ScreenContainer,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import {
  ONBOARDING_SLIDES,
  OnboardingSlide,
} from '../features/onboarding/onboardingSlides';
import {
  colors,
  MAX_FONT_SCALE,
  radius,
  spacing,
  typography,
} from '../theme';

export function OnboardingScreen() {
  const { user, completeOnboarding, skipOnboarding, isAuthenticating } =
    useAuth();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const totalSteps = ONBOARDING_SLIDES.length;
  const isLastStep = activeIndex === totalSteps - 1;
  const progressPercent = ((activeIndex + 1) / totalSteps) * 100;

  const goToStep = (index: number) => {
    const clamped = Math.max(0, Math.min(totalSteps - 1, index));
    setActiveIndex(clamped);
    listRef.current?.scrollToIndex({ index: clamped, animated: true });
  };

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    if (width <= 0) {
      return;
    }
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    if (nextIndex >= 0 && nextIndex < totalSteps) {
      setActiveIndex(nextIndex);
    }
  };

  const handleContinue = () => {
    if (!isLastStep) {
      goToStep(activeIndex + 1);
      return;
    }
    void completeOnboarding();
  };

  const handleSkip = () => {
    void skipOnboarding();
  };

  return (
    <ScreenContainer>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <Text style={[typography.label, styles.stepLabel]}>
              Step {activeIndex + 1} of {totalSteps}
            </Text>
            {!isLastStep ? (
              <Button
                label="Skip"
                variant="ghost"
                size="sm"
                fullWidth={false}
                disabled={isAuthenticating}
                onPress={handleSkip}
                accessibilityHint="Skips onboarding and opens the Findora feed"
              />
            ) : (
              <View style={styles.skipPlaceholder} />
            )}
          </View>

          <View
            style={styles.progressTrack}
            accessibilityRole="progressbar"
            accessibilityValue={{
              min: 1,
              max: totalSteps,
              now: activeIndex + 1,
            }}
          >
            <View
              style={[styles.progressFill, { width: `${progressPercent}%` }]}
            />
          </View>
        </View>

        <FlatList
          ref={listRef}
          data={ONBOARDING_SLIDES}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          renderItem={({ item }) => (
            <View style={[styles.slideWrapper, { width }]}>
              <Card variant="elevated" style={styles.slideCard}>
                <View style={styles.accentPill}>
                  <Text style={[typography.caption, styles.accentText]}>
                    {item.accentLabel}
                  </Text>
                </View>

                <View style={styles.iconCircle}>
                  <AppIcon name={item.icon} size="xl" color={colors.primary} />
                </View>

                <Text
                  accessibilityRole="header"
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                  style={[typography.screenTitle, styles.slideTitle]}
                >
                  {item.title}
                </Text>
                <Text
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                  style={[typography.label, styles.slideSubtitle]}
                >
                  {item.subtitle}
                </Text>
                <Text
                  maxFontSizeMultiplier={MAX_FONT_SCALE}
                  style={[typography.body, styles.slideDescription]}
                >
                  {item.description}
                </Text>

                <View style={styles.bulletsList}>
                  {item.bullets.map((bullet) => (
                    <View key={bullet} style={styles.bulletRow}>
                      <AppIcon
                        name="checkmark-circle"
                        size="sm"
                        color={colors.primary}
                      />
                      <Text style={[typography.body, styles.bulletText]}>
                        {bullet}
                      </Text>
                    </View>
                  ))}
                </View>

                {item.id === 'recover' ? (
                  <SafetyBanner
                    title={`Ready for ${user?.neighbourhood ?? 'your neighbourhood'}`}
                    description="You can review these safety tips or replay this tour anytime from your Profile."
                    tone="trust"
                  />
                ) : null}
              </Card>
            </View>
          )}
        />

        <View style={styles.footer}>
          <View style={styles.dotsRow}>
            {ONBOARDING_SLIDES.map((slide, index) => {
              const active = index === activeIndex;
              return (
                <Pressable
                  key={slide.id}
                  onPress={() => goToStep(index)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Go to step ${index + 1}: ${slide.title}`}
                  style={[
                    styles.dot,
                    active ? styles.dotActive : styles.dotInactive,
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.actionsRow}>
            {activeIndex > 0 ? (
              <View style={styles.backWrapper}>
                <Button
                  label="Back"
                  variant="outline"
                  disabled={isAuthenticating}
                  onPress={() => goToStep(activeIndex - 1)}
                />
              </View>
            ) : null}

            <View style={styles.continueWrapper}>
              <Button
                label={isLastStep ? 'Get Started' : 'Continue'}
                rightIcon={
                  isLastStep
                    ? 'checkmark-circle-outline'
                    : 'arrow-forward-outline'
                }
                loading={isAuthenticating}
                onPress={handleContinue}
              />
            </View>
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 44,
  },
  stepLabel: {
    color: colors.textMuted,
  },
  skipPlaceholder: {
    width: 56,
    height: 44,
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.borderSubtle,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  slideWrapper: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    justifyContent: 'center',
  },
  slideCard: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  accentPill: {
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  accentText: {
    color: colors.primaryDark,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  slideTitle: {
    color: colors.textPrimary,
    textAlign: 'center',
  },
  slideSubtitle: {
    color: colors.primary,
    textAlign: 'center',
  },
  slideDescription: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  bulletsList: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bulletText: {
    color: colors.textSecondary,
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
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
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  backWrapper: {
    flex: 1,
  },
  continueWrapper: {
    flex: 2,
  },
});
