export interface PasswordRuleResult {
  id: string;
  label: string;
  passed: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Enter a valid email address (e.g. name@example.com).';
  }
  return undefined;
}

export function validateFullName(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Full name is required.';
  }
  if (trimmed.length < 2) {
    return 'Full name must be at least 2 characters.';
  }
  if (trimmed.length > 50) {
    return 'Full name cannot exceed 50 characters.';
  }
  return undefined;
}

export function validateNeighbourhood(neighbourhood: string): string | undefined {
  const trimmed = neighbourhood.trim();
  if (!trimmed) {
    return 'Neighbourhood name is required.';
  }
  if (trimmed.length < 2) {
    return 'Enter at least 2 characters for your neighbourhood.';
  }
  if (trimmed.length > 60) {
    return 'Neighbourhood name cannot exceed 60 characters.';
  }
  return undefined;
}

export function getPasswordRules(password: string): PasswordRuleResult[] {
  return [
    {
      id: 'length',
      label: 'At least 8 characters',
      passed: password.length >= 8,
    },
    {
      id: 'uppercase',
      label: 'One uppercase letter (A-Z)',
      passed: /[A-Z]/.test(password),
    },
    {
      id: 'lowercase',
      label: 'One lowercase letter (a-z)',
      passed: /[a-z]/.test(password),
    },
    {
      id: 'number',
      label: 'One number (0-9)',
      passed: /\d/.test(password),
    },
    {
      id: 'special',
      label: 'One special character (!@#$...)',
      passed: /[^A-Za-z0-9]/.test(password),
    },
  ];
}

export function validatePassword(password: string): string | undefined {
  if (!password) {
    return 'Password is required.';
  }
  const failingRule = getPasswordRules(password).find((rule) => !rule.passed);
  if (failingRule) {
    return `Password requirement missing: ${failingRule.label.toLowerCase()}.`;
  }
  return undefined;
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string
): string | undefined {
  if (!confirmPassword) {
    return 'Please confirm your password.';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }
  return undefined;
}
