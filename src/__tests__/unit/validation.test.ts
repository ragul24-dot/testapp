import {
  getPasswordRules,
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validateNeighbourhood,
  validatePassword,
} from '../../features/auth/validation';
import { validateMessageBody } from '../../features/messaging/messageValidation';
import {
  detectSensitiveInfo,
  getLocalIsoDate,
  hasValidationErrors,
  validateOccurredDate,
  validateReportInput,
} from '../../features/reports/reportValidation';
import { CreateReportInput } from '../../features/reports/types';
import { analyzeSuspiciousContent } from '../../features/safety/safetyService';

describe('Auth Validation Unit Tests', () => {
  it('validates email addresses accurately', () => {
    expect(validateEmail('')).toBe('Email address is required.');
    expect(validateEmail('not-an-email')).toContain('valid email');
    expect(validateEmail('neighbour@example.com')).toBeUndefined();
    expect(validateEmail('  alex@findora.admin  ')).toBeUndefined();
  });

  it('validates full name and neighbourhood bounds', () => {
    expect(validateFullName('')).toBe('Full name is required.');
    expect(validateFullName('A')).toContain('at least 2');
    expect(validateFullName('A'.repeat(51))).toContain('cannot exceed 50');
    expect(validateFullName('Ananya Rao')).toBeUndefined();

    expect(validateNeighbourhood('')).toBe('Neighbourhood name is required.');
    expect(validateNeighbourhood('O')).toContain('at least 2');
    expect(validateNeighbourhood('Oakwood Park')).toBeUndefined();
  });

  it('enforces all password complexity rules and confirmation matching', () => {
    const weakRules = getPasswordRules('abc');
    expect(weakRules.filter((r) => r.passed)).toHaveLength(1);

    expect(validatePassword('')).toBe('Password is required.');
    expect(validatePassword('lowercase1!')).toContain('uppercase');
    expect(validatePassword('Findora!2026')).toBeUndefined();

    expect(validateConfirmPassword('Findora!2026', '')).toBe(
      'Please confirm your password.'
    );
    expect(validateConfirmPassword('Findora!2026', 'Mismatch!2026')).toBe(
      'Passwords do not match.'
    );
    expect(validateConfirmPassword('Findora!2026', 'Findora!2026')).toBeUndefined();
  });
});

describe('Report Validation & Privacy Protection Unit Tests', () => {
  const buildBaseReport = (
    overrides: Partial<CreateReportInput> = {}
  ): CreateReportInput => ({
    type: 'lost',
    category: 'keys',
    title: 'Silver house keys with blue tag',
    description:
      'Set of three silver keys attached to a small teal fabric keychain.',
    dateOccurred: getLocalIsoDate(0),
    neighbourhood: 'Oakwood Park',
    locationHint: 'Near Elm St bakery crosswalk',
    reporterName: 'Ananya Rao',
    contactPreference: 'in_app_message',
    contactHint: '',
    privacySettings: {
      hideExactAddress: true,
      showReporterName: true,
      allowPublicComments: true,
    },
    rewardOffered: false,
    imageUris: [],
    ...overrides,
  });

  it('detects sensitive personal data in public report fields', () => {
    expect(detectSensitiveInfo('Call me on 555-234-8890')).toContain(
      'phone, card, or ID numbers'
    );
    expect(detectSensitiveInfo('Email me at alex@example.com')).toContain(
      'email addresses'
    );
    expect(detectSensitiveInfo('PIN is 4321 and CVV is 999')).toContain(
      'sensitive terms'
    );
    expect(
      detectSensitiveInfo('Black leather bifold wallet with Brass zip')
    ).toBeUndefined();
  });

  it('validates occurred dates against calendar validity and future dates', () => {
    expect(validateOccurredDate('')).toContain('specify the date');
    expect(validateOccurredDate('26-12-2026')).toContain('YYYY-MM-DD');
    expect(validateOccurredDate('2026-02-30')).toContain('valid calendar date');
    expect(validateOccurredDate(getLocalIsoDate(2))).toContain(
      'cannot be in the future'
    );
    expect(validateOccurredDate(getLocalIsoDate(-1))).toBeUndefined();
  });

  it('validates lost report, found pickup instructions, reward details, and photo cap', () => {
    const validLost = validateReportInput(buildBaseReport());
    expect(hasValidationErrors(validLost)).toBe(false);

    const badLost = validateReportInput(
      buildBaseReport({
        title: 'Key',
        description: 'Too short',
        rewardOffered: true,
        rewardAmount: '',
        imageUris: ['a', 'b', 'c', 'd'],
      })
    );
    expect(badLost.title).toContain('at least 5');
    expect(badLost.description).toContain('at least 15');
    expect(badLost.rewardAmount).toBeTruthy();
    expect(badLost.imageUris).toContain('up to 3 photos');

    const badFound = validateReportInput(
      buildBaseReport({
        type: 'found',
        pickupInstructions: 'Soon',
      })
    );
    expect(badFound.pickupInstructions).toContain('at least 10');

    const validFound = validateReportInput(
      buildBaseReport({
        type: 'found',
        pickupInstructions: 'Ask the front desk barista with tag description.',
      })
    );
    expect(hasValidationErrors(validFound)).toBe(false);
  });
});

describe('Messaging Validation & Safety Detection Unit Tests', () => {
  it('blocks phone numbers, email addresses, and external contact solicitation in chat', () => {
    expect(validateMessageBody('')).toContain('Enter a message');
    expect(validateMessageBody('Hi there, call me at 415 555 0199')).toContain(
      'phone numbers'
    );
    expect(validateMessageBody('Reach me at user@example.com')).toContain(
      'email addresses'
    );
    expect(validateMessageBody('Message me on WhatsApp later')).toContain(
      'inside Findora'
    );
    expect(
      validateMessageBody(
        'Hi! Does the keychain have a small brass compass charm?'
      )
    ).toBeUndefined();
  });

  it('flags scam payment cues, phishing links, and isolated meetup requests', () => {
    expect(analyzeSuspiciousContent('Meet near Elm St Bakery at noon').level).toBe(
      'none'
    );

    const linkResult = analyzeSuspiciousContent(
      'Check details at https://example.com/claim'
    );
    expect(linkResult.level).toBe('warning');
    expect(linkResult.warnings).toHaveLength(1);

    const scamResult = analyzeSuspiciousContent(
      'Send a gift card advance payment and come alone to a secret location.'
    );
    expect(scamResult.level).toBe('high_risk');
    expect(scamResult.warnings.length).toBeGreaterThanOrEqual(2);
  });
});
