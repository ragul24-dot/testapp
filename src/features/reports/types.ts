export type ReportType = 'lost' | 'found';

export type ReportStatus = 'open' | 'resolved';

export type ReportCategory =
  | 'pets'
  | 'keys'
  | 'wallet'
  | 'electronics'
  | 'documents'
  | 'other';

export interface LostFoundReport {
  id: string;
  type: ReportType;
  status: ReportStatus;
  category: ReportCategory;
  title: string;
  description: string;
  neighbourhood: string;
  locationHint: string;
  reportedAt: string;
  reporterName: string;
  contactHint: string;
}

export interface CreateReportInput {
  type: ReportType;
  category: ReportCategory;
  title: string;
  description: string;
  neighbourhood: string;
  locationHint: string;
  reporterName: string;
  contactHint: string;
}
