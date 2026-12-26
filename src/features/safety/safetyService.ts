export type SuspicionLevel = 'none' | 'warning' | 'high_risk';

export interface SuspiciousContentAnalysis {
  level: SuspicionLevel;
  warnings: string[];
}

const PAYMENT_SCAM_REGEX =
  /\b(wire\s*transfer|gift\s*card|crypto|bitcoin|usdt|venmo|zelle|cashapp|paypal|upfront\s*fee|advance\s*payment|send\s*money|deposit\s*first)\b/i;

const EXTERNAL_LINK_REGEX =
  /(?:https?:\/\/|www\.|\bbit\.ly\b|\btinyurl\.com\b|\bt\.me\/)/i;

const UNSAFE_MEETUP_REGEX =
  /\b(come\s*alone|late\s*night\s*alley|back\s*alley|no\s*police|don'?t\s*tell\s*anyone|secret\s*location)\b/i;

export function analyzeSuspiciousContent(
  text: string
): SuspiciousContentAnalysis {
  const trimmed = text.trim();
  if (!trimmed) {
    return { level: 'none', warnings: [] };
  }

  const warnings: string[] = [];
  let highRisk = false;

  if (PAYMENT_SCAM_REGEX.test(trimmed)) {
    highRisk = true;
    warnings.push(
      'Mentions upfront payments, gift cards, or money transfers. Never pay fees before verifying an item in person.'
    );
  }

  if (EXTERNAL_LINK_REGEX.test(trimmed)) {
    warnings.push(
      'Contains an external web link. Be cautious of phishing links outside Findora.'
    );
  }

  if (UNSAFE_MEETUP_REGEX.test(trimmed)) {
    highRisk = true;
    warnings.push(
      'Suggests a private or isolated meetup. Always choose well-lit public places during daytime.'
    );
  }

  return {
    level: highRisk ? 'high_risk' : warnings.length > 0 ? 'warning' : 'none',
    warnings,
  };
}
