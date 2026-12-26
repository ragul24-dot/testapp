import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppIcon,
  Button,
  Card,
  EmptyState,
  FormField,
  LoadingState,
  RetryState,
  SafetyBanner,
  SkeletonCard,
  StatusBadge,
} from '../components';
import { colors, radius, spacing, typography } from '../theme';

const COLOR_SWATCHES = [
  { label: 'Primary', hex: colors.primary },
  { label: 'Primary Dark', hex: colors.primaryDark },
  { label: 'Ink Primary', hex: colors.textPrimary },
  { label: 'Ink Secondary', hex: colors.textSecondary },
  { label: 'Lost Bg', hex: colors.lostBg },
  { label: 'Found Bg', hex: colors.foundBg },
];

export function DesignSystemScreen() {
  const [sampleText, setSampleText] = useState('');

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[typography.screenTitle, styles.heading]}>
        Findora Design System
      </Text>
      <Text style={[typography.body, styles.subheading]}>
        Mobile-first, WCAG AA accessible primitives built for community trust.
      </Text>

      <Text style={[typography.sectionTitle, styles.sectionTitle]}>Colors</Text>
      <View style={styles.swatchGrid}>
        {COLOR_SWATCHES.map((swatch) => (
          <Card key={swatch.label} variant="outlined" style={styles.swatchCard}>
            <View
              style={[styles.swatchColor, { backgroundColor: swatch.hex }]}
            />
            <Text style={[typography.caption, styles.swatchLabel]}>
              {swatch.label}
            </Text>
            <Text style={[typography.caption, styles.swatchHex]}>
              {swatch.hex}
            </Text>
          </Card>
        ))}
      </View>

      <Text style={[typography.sectionTitle, styles.sectionTitle]}>
        Typography
      </Text>
      <Card variant="outlined" style={styles.stackCard}>
        <Text style={[typography.display, styles.ink]}>Display Heading</Text>
        <Text style={[typography.screenTitle, styles.ink]}>Screen Title</Text>
        <Text style={[typography.sectionTitle, styles.ink]}>Section Title</Text>
        <Text style={[typography.cardTitle, styles.ink]}>Card Title</Text>
        <Text style={[typography.body, styles.inkSecondary]}>
          Body copy optimized at 15px / 22px line-height for mobile legibility.
        </Text>
        <Text style={[typography.caption, styles.inkMuted]}>
          Caption & timestamp metadata
        </Text>
      </Card>

      <Text style={[typography.sectionTitle, styles.sectionTitle]}>
        Status Badges & Icons
      </Text>
      <Card variant="outlined" style={styles.rowWrapCard}>
        <StatusBadge type="lost" status="open" />
        <StatusBadge type="found" status="open" />
        <StatusBadge type="lost" status="potential_match" />
        <StatusBadge type="found" status="contacted" />
        <StatusBadge type="found" status="recovered" />
        <StatusBadge type="lost" status="closed" />
        <StatusBadge type="lost" status="expired" />
        <AppIcon name="paw-outline" size="md" color={colors.primary} />
        <AppIcon name="key-outline" size="md" color={colors.primary} />
        <AppIcon name="shield-checkmark-outline" size="md" color={colors.primary} />
      </Card>

      <Text style={[typography.sectionTitle, styles.sectionTitle]}>Buttons</Text>
      <Card variant="outlined" style={styles.stackCard}>
        <Button label="Primary Action" onPress={() => {}} variant="primary" />
        <Button label="Outline Action" onPress={() => {}} variant="outline" />
        <Button label="Secondary Action" onPress={() => {}} variant="secondary" />
        <Button label="Danger Action" onPress={() => {}} variant="danger" />
        <Button label="Loading State" onPress={() => {}} loading />
      </Card>

      <Text style={[typography.sectionTitle, styles.sectionTitle]}>
        Form Fields & Banners
      </Text>
      <Card variant="outlined" style={styles.stackCard}>
        <FormField
          label="Item Title"
          required
          leftIcon="pricetag-outline"
          value={sampleText}
          onChangeText={setSampleText}
          placeholder="e.g. Blue canvas backpack"
          helperText="Include colour or brand if known."
        />
        <FormField
          label="Location"
          required
          leftIcon="location-outline"
          value=""
          onChangeText={() => {}}
          placeholder="Enter neighbourhood"
          errorText="Neighbourhood name is required."
        />
        <SafetyBanner
          title="Safe Meetup Tip"
          description="Meet in well-lit public places when returning items."
          tone="trust"
        />
      </Card>

      <Text style={[typography.sectionTitle, styles.sectionTitle]}>
        Loading & Empty States
      </Text>
      <SkeletonCard />
      <Card variant="outlined">
        <LoadingState message="Loading nearby reports..." />
      </Card>
      <Card variant="outlined">
        <EmptyState
          title="No reports nearby"
          subtitle="Check back soon or post a new lost or found report."
          actionLabel="Post a Report"
          onAction={() => {}}
        />
      </Card>
      <Card variant="outlined">
        <RetryState
          message="Network timeout while refreshing neighbourhood alerts."
          onRetry={() => {}}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  heading: {
    color: colors.textPrimary,
  },
  subheading: {
    color: colors.textSecondary,
  },
  sectionTitle: {
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  swatchCard: {
    width: '48%',
    padding: spacing.sm,
    gap: spacing.xs,
  },
  swatchColor: {
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  swatchLabel: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  swatchHex: {
    color: colors.textMuted,
  },
  stackCard: {
    gap: spacing.md,
  },
  rowWrapCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ink: {
    color: colors.textPrimary,
  },
  inkSecondary: {
    color: colors.textSecondary,
  },
  inkMuted: {
    color: colors.textMuted,
  },
});
