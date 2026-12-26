import { CreateReportInput } from './types';

export interface ReportValidationErrors {
  title?: string;
  description?: string;
  dateOccurred?: string;
  neighbourhood?: string;
  locationHint?: string;
  contactHint?: string;
  rewardAmount?: string;
  pickupInstructions?: string;
  imageUris?: string;
}

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const CARD_OR_ID_NUMBER_REGEX = /(?:\d[ -]?){9,19}/;
const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const SENSITIVE_KEYWORD_REGEX = /\b(cvv|cvc|pin|passcode|password|ssn|passport|license\s*(?:no|number|#))\b/i;

export function detectSensitiveInfo(text: string): string | undefined {
  const trimmed = text.trim();
  if (!trimmed) {
    return undefined;
  }

  if (SENSITIVE_KEYWORD_REGEX.test(trimmed)) {
    return 'Remove sensitive terms (PIN, password, CVV, SSN, or ID numbers) before publishing.';
  }

  if (CARD_OR_ID_NUMBER_REGEX.test(trimmed)) {
    return 'Do not include phone, card, or ID numbers in public fields.';
  }

  if (EMAIL_REGEX.test(trimmed)) {
    return 'Keep email addresses out of public text—use Contact Preference instead.';
  }

  return undefined;
}

export function getLocalIsoDate(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateOccurredDate(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Please specify the date the item was lost or found.';
  }
  if (!ISO_DATE_REGEX.test(trimmed)) {
    return 'Use YYYY-MM-DD format (e.g. 2026-12-26).';
  }
  const [y, m, d] = trimmed.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return 'Enter a valid calendar date.';
  }

  const todayStr = getLocalIsoDate(0);
  if (trimmed > todayStr) {
    return 'Date cannot be in the future.';
  }
  return undefined;
}

export function validateReportInput(
  input: CreateReportInput
): ReportValidationErrors {
  const errors: ReportValidationErrors = {};

  const title = input.title.trim();
  if (!title) {
    errors.title = 'Item title is required.';
  } else if (title.length < 5) {
    errors.title = 'Title must be at least 5 characters.';
  } else if (title.length > 80) {
    errors.title = 'Title cannot exceed 80 characters.';
  } else {
    const titleSensitive = detectSensitiveInfo(title);
    if (titleSensitive) {
      errors.title = titleSensitive;
    }
  }

  const description = input.description.trim();
  if (!description) {
    errors.description = 'Item description is required.';
  } else if (description.length < 15) {
    errors.description =
      'Add at least 15 characters (colour, brand, or general appearance).';
  } else if (description.length > 600) {
    errors.description = 'Description cannot exceed 600 characters.';
  } else {
    const descSensitive = detectSensitiveInfo(description);
    if (descSensitive) {
      errors.description = descSensitive;
    }
  }

  const dateError = validateOccurredDate(input.dateOccurred);
  if (dateError) {
    errors.dateOccurred = dateError;
  }

  const neighbourhood = input.neighbourhood.trim();
  if (!neighbourhood) {
    errors.neighbourhood = 'Neighbourhood is required.';
  } else if (neighbourhood.length < 2) {
    errors.neighbourhood = 'Neighbourhood must be at least 2 characters.';
  }

  const locationHint = input.locationHint.trim();
  if (!locationHint) {
    errors.locationHint =
      input.type === 'found'
        ? 'Specify where the item was found (landmark or intersection).'
        : 'Add an approximate location (e.g. street corner, park, or landmark).';
  } else if (locationHint.length < 4) {
    errors.locationHint =
      'Approximate location must be at least 4 characters.';
  } else {
    const locationSensitive = detectSensitiveInfo(locationHint);
    if (locationSensitive) {
      errors.locationHint = locationSensitive;
    }
  }

  const contactHint = input.contactHint.trim();
  if (input.contactPreference !== 'in_app_message' && contactHint.length < 4) {
    errors.contactHint =
      input.contactPreference === 'phone_masked'
        ? 'Enter preferred texting hours or a safe contact note.'
        : 'Specify which local community desk or shop holds/receives updates.';
  }

  if (input.type === 'found') {
    const pickup = (input.pickupInstructions ?? '').trim();
    if (!pickup) {
      errors.pickupInstructions =
        'Add pickup instructions so the owner knows how to verify and collect it.';
    } else if (pickup.length < 10) {
      errors.pickupInstructions =
        'Pickup instructions must be at least 10 characters.';
    } else if (pickup.length > 300) {
      errors.pickupInstructions =
        'Pickup instructions cannot exceed 300 characters.';
    } else {
      const pickupSensitive = detectSensitiveInfo(pickup);
      if (pickupSensitive) {
        errors.pickupInstructions = pickupSensitive;
      }
    }
  }

  if (input.type === 'lost' && input.rewardOffered) {
    const reward = (input.rewardAmount ?? '').trim();
    if (!reward) {
      errors.rewardAmount =
        'Specify a reward amount or note (e.g. $25 or Thank-you gift).';
    } else if (reward.length < 2) {
      errors.rewardAmount = 'Reward description is too short.';
    }
  }

  if (input.imageUris.length > 3) {
    errors.imageUris = 'You can attach up to 3 photos per report.';
  }

  return errors;
}

export function hasValidationErrors(errors: ReportValidationErrors): boolean {
  return Object.values(errors).some(Boolean);
}
