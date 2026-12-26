import { detectSensitiveInfo } from '../reports/reportValidation';

const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
// Matches phone numbers with 7+ digits separated by spaces, dashes, dots, or parentheses
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,3}\d{3,4}/;
const CONTACT_SOLICITATION_REGEX = /\b(call\s+me|text\s+me|whatsapp|telegram|my\s+(?:number|phone|email|gmail|yahoo))\b/i;

export const MAX_MESSAGE_LENGTH = 500;

export function validateMessageBody(body: string): string | undefined {
  const trimmed = body.trim();
  if (!trimmed) {
    return 'Enter a message before sending.';
  }
  if (trimmed.length < 2) {
    return 'Message must be at least 2 characters.';
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    return `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`;
  }

  if (EMAIL_REGEX.test(trimmed)) {
    return 'For your safety, email addresses cannot be shared in chat. Communicate directly in Findora.';
  }

  if (PHONE_REGEX.test(trimmed)) {
    return 'For your safety, phone numbers cannot be shared in chat. Coordinate using public landmarks.';
  }

  if (CONTACT_SOLICITATION_REGEX.test(trimmed)) {
    return 'Keep communication inside Findora—do not share or ask for external phone/email contact.';
  }

  const sensitiveError = detectSensitiveInfo(trimmed);
  if (sensitiveError) {
    return sensitiveError;
  }

  return undefined;
}
