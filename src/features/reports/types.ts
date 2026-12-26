export type ReportType = 'lost' | 'found';

export type ReportStatus =
  | 'open'
  | 'potential_match'
  | 'contacted'
  | 'recovered'
  | 'closed'
  | 'expired';

export type ReportCategory =
  | 'pets'
  | 'keys'
  | 'wallet'
  | 'electronics'
  | 'documents'
  | 'other';

export type ContactPreference =
  | 'in_app_message'
  | 'phone_masked'
  | 'community_desk';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type SafeStorageStatus =
  | 'with_finder'
  | 'local_business'
  | 'community_desk'
  | 'police_station';

export type LocationSource = 'map' | 'gps' | 'manual';

export interface ApproxCoordinates {
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export interface ReportPrivacySettings {
  hideExactAddress: boolean;
  showReporterName: boolean;
  allowPublicComments: boolean;
}

export interface ReportActivityEntry {
  id: string;
  reportId: string;
  fromStatus?: ReportStatus;
  toStatus: ReportStatus;
  actorName: string;
  note: string;
  createdAt: string;
}

export interface LostFoundReport {
  id: string;
  type: ReportType;
  status: ReportStatus;
  category: ReportCategory;
  title: string;
  description: string;
  neighbourhood: string;
  locationHint: string;
  locationSource?: LocationSource;
  approxCoordinates?: ApproxCoordinates;
  dateOccurred: string; // YYYY-MM-DD
  timeOfDay?: TimeOfDay;
  reportedAt: string; // ISO-8601 UTC timestamp
  reporterId?: string;
  reporterName: string;
  contactPreference: ContactPreference;
  contactHint: string;
  imageUris: string[];
  rewardOffered: boolean;
  rewardAmount?: string;
  safeStorageStatus?: SafeStorageStatus;
  pickupInstructions?: string;
  privacySettings: ReportPrivacySettings;
  activityHistory: ReportActivityEntry[];
}

export interface CreateReportInput {
  type: ReportType;
  category: ReportCategory;
  title: string;
  description: string;
  neighbourhood: string;
  locationHint: string;
  locationSource?: LocationSource;
  approxCoordinates?: ApproxCoordinates;
  dateOccurred: string;
  timeOfDay?: TimeOfDay;
  reporterId?: string;
  reporterName: string;
  contactPreference: ContactPreference;
  contactHint: string;
  imageUris: string[];
  rewardOffered: boolean;
  rewardAmount?: string;
  safeStorageStatus?: SafeStorageStatus;
  pickupInstructions?: string;
  privacySettings: ReportPrivacySettings;
}

export interface ReportDraft extends CreateReportInput {
  savedAt: string;
}

export interface ReportTip {
  id: string;
  reportId: string;
  senderName: string;
  message: string;
  createdAt: string;
}

export type AbuseReason =
  | 'spam'
  | 'sensitive_info'
  | 'unsafe_content'
  | 'already_resolved';
