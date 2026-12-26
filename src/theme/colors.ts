/**
 * Findora Design System — Accessible Color Palette
 *
 * Contrast targets:
 * - Primary ink (#0F172A) on surface (#FFFFFF): ~17.4:1 (WCAG AAA)
 * - Secondary ink (#334155) on surface (#FFFFFF): ~10.3:1 (WCAG AAA)
 * - Muted ink (#475569) on surface (#FFFFFF): ~7.5:1, on #F1F5F9: ~6.8:1 (WCAG AA+)
 * - White (#FFFFFF) on primary (#0F766E): ~5.4:1 (WCAG AA)
 */
export const colors = {
  // Brand — Trustworthy Community Teal
  primary: '#0F766E',
  primaryPressed: '#0D5E58',
  primaryLight: '#CCFBF1',
  primaryTint: '#F0FDFA',
  primaryDark: '#115E59',

  // Secondary — Warm Neighbourly Slate / Amber accent
  secondary: '#1E293B',
  secondaryTint: '#F1F5F9',

  // Surfaces & Backgrounds
  background: '#F7F9F8',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  surfacePressed: '#F8FAFC',

  // Text Hierarchy (all >= 4.5:1 on white, background, and muted surfaces)
  textPrimary: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#475569',
  textOnPrimary: '#FFFFFF',

  // Borders & Dividers
  border: '#CBD5E1',
  borderSubtle: '#E2E8F0',
  borderFocus: '#0F766E',

  // Semantic Status — Lost / Found / Reunited
  lostText: '#991B1B',
  lostBg: '#FEE2E2',
  lostBorder: '#FCA5A5',

  foundText: '#065F46',
  foundBg: '#D1FAE5',
  foundBorder: '#6EE7B7',

  resolvedText: '#334155',
  resolvedBg: '#E2E8F0',
  resolvedBorder: '#CBD5E1',

  // Feedback & Safety States
  infoText: '#1E40AF',
  infoBg: '#DBEAFE',
  infoBorder: '#93C5FD',

  warningText: '#92400E',
  warningBg: '#FEF3C7',
  warningBorder: '#FCD34D',

  error: '#DC2626',
  errorText: '#991B1B',
  errorBg: '#FEF2F2',
  errorBorder: '#FCA5A5',

  skeletonBase: '#E2E8F0',
  skeletonHighlight: '#F1F5F9',

  white: '#FFFFFF',
} as const;

export type ColorToken = keyof typeof colors;
