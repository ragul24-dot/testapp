import { TextProps, TextStyle } from 'react-native';

/**
 * Supports system dynamic font scaling up to 200% while preventing
 * extreme layout overflow on compact mobile screens.
 */
export const MAX_FONT_SCALE = 2.0;

export const SCALABLE_TEXT_PROPS: Pick<
  TextProps,
  'allowFontScaling' | 'maxFontSizeMultiplier'
> = {
  allowFontScaling: true,
  maxFontSizeMultiplier: MAX_FONT_SCALE,
};

export const SCALABLE_HEADER_PROPS: Pick<
  TextProps,
  'allowFontScaling' | 'maxFontSizeMultiplier' | 'accessibilityRole'
> = {
  allowFontScaling: true,
  maxFontSizeMultiplier: MAX_FONT_SCALE,
  accessibilityRole: 'header',
};

export const typography = {
  display: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  screenTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
  },
  bodyStrong: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  button: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
