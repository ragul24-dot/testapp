import { colors, MAX_FONT_SCALE } from '../../theme';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const channels = hexToRgb(hex).map((v) => {
    const srgb = v / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Theme Accessibility Contrast & Scalable Typography Tests', () => {
  it('meets WCAG AA (>= 4.5:1) contrast for all text/background pairings', () => {
    expect(contrastRatio(colors.textPrimary, colors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.textSecondary, colors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.textMuted, colors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.textMuted, colors.surfaceMuted)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.textMuted, colors.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.textOnPrimary, colors.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.lostText, colors.lostBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.foundText, colors.foundBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.warningText, colors.warningBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.errorText, colors.errorBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.infoText, colors.infoBg)).toBeGreaterThanOrEqual(4.5);
  });

  it('configures dynamic font scaling ceiling up to 2.0x', () => {
    expect(MAX_FONT_SCALE).toBeGreaterThanOrEqual(1.8);
    expect(MAX_FONT_SCALE).toBeLessThanOrEqual(2.5);
  });
});
