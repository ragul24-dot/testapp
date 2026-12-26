export type ReportType = 'lost' | 'found';

export type ReportStatus = 'open' | 'resolved';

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

export interface ReportPrivacySettings {
  hideExactAddress: boolean;
  showReporterName: boolean;
  allowPublicComments: boolean;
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
  dateOccurred: string; // YYYY-MM-DD
  timeOfDay?: TimeOfDay;
  reportedAt: string; // ISO-8601 UTC timestamp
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

export interface CreateReportInput {
  type: ReportType;
  category: ReportCategory;
  title: string;
  description: string;
  neighbourhood: string;
  locationHint: string;
  dateOccurred: string;
  timeOfDay?: TimeOfDay;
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
