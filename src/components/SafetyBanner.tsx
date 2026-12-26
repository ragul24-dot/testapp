import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, MAX_FONT_SCALE, radius, spacing, typography } from '../theme';
import { AppIcon, AppIconName } from './AppIcon';

export type BannerTone = 'info' | 'warning' | 'trust';

interface SafetyBannerProps {
  title: string;
  description: string;
  tone?: BannerTone;
  iconName?: AppIconName;
}

export function SafetyBanner({
  title,
  description,
  tone = 'trust',
  iconName = 'shield-checkmark-outline',
}: SafetyBannerProps) {
  const palette = TONE_STYLES[tone];

  return (
    <View
      accessible
      accessibilityRole={tone === 'warning' ? 'alert' : 'text'}
      accessibilityLabel={`${title}. ${description}`}
      style={[
        styles.banner,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <View style={styles.iconWrap}>
        <AppIcon name={iconName} size="md" color={palette.text} />
      </View>
      <View style={styles.textColumn}>
        <Text
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[typography.label, { color: palette.text }]}
        >
          {title}
        </Text>
        <Text
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={[typography.caption, styles.description, { color: palette.text }]}
        >
          {description}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  iconWrap: {
    paddingTop: 2,
  },
  textColumn: {
    flex: 1,
    gap: spacing.xxs,
  },
  description: {
    lineHeight: 17,
  },
});

const TONE_STYLES: Record<BannerTone, { bg: string; border: string; text: string }> = {
  trust: {
    bg: colors.primaryTint,
    border: colors.primaryLight,
    text: colors.primaryDark,
  },
  info: {
    bg: colors.infoBg,
    border: colors.infoBorder,
    text: colors.infoText,
  },
  warning: {
    bg: colors.warningBg,
    border: colors.warningBorder,
    text: colors.warningText,
  },
};
