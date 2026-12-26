import { AppIconName } from '../../components/AppIcon';
import { colors } from '../../theme';
import { LostFoundReport, ReportStatus } from './types';

export interface ReportStatusMeta {
  id: ReportStatus;
  label: string;
  description: string;
  icon: AppIconName;
  bg: string;
  border: string;
  text: string;
  isActive: boolean;
}

export const REPORT_STATUS_META: Record<ReportStatus, ReportStatusMeta> = {
  open: {
    id: 'open',
    label: 'Open',
    description: 'Active report visible to nearby neighbours',
    icon: 'radio-button-on',
    bg: colors.primaryTint,
    border: colors.primaryLight,
    text: colors.primaryDark,
    isActive: true,
  },
  potential_match: {
    id: 'potential_match',
    label: 'Potential Match',
    description: 'A possible Lost/Found match is under review',
    icon: 'sparkles',
    bg: colors.infoBg,
    border: colors.infoBorder,
    text: colors.infoText,
    isActive: true,
  },
  contacted: {
    id: 'contacted',
    label: 'Contacted',
    description: 'Owner and neighbour are actively coordinating',
    icon: 'chatbubbles-outline',
    bg: colors.primaryLight,
    border: colors.primary,
    text: colors.primaryDark,
    isActive: true,
  },
  recovered: {
    id: 'recovered',
    label: 'Recovered',
    description: 'Item has been safely reunited with its owner',
    icon: 'checkmark-circle',
    bg: colors.foundBg,
    border: colors.foundBorder,
    text: colors.foundText,
    isActive: false,
  },
  closed: {
    id: 'closed',
    label: 'Closed',
    description: 'Report closed manually by the owner',
    icon: 'close-circle-outline',
    bg: colors.resolvedBg,
    border: colors.resolvedBorder,
    text: colors.resolvedText,
    isActive: false,
  },
  expired: {
    id: 'expired',
    label: 'Expired',
    description: 'Report aged out without recent activity',
    icon: 'time-outline',
    bg: colors.warningBg,
    border: colors.warningBorder,
    text: colors.warningText,
    isActive: false,
  },
};

export const REPORT_STATUS_OPTIONS: ReportStatusMeta[] = [
  REPORT_STATUS_META.open,
  REPORT_STATUS_META.potential_match,
  REPORT_STATUS_META.contacted,
  REPORT_STATUS_META.recovered,
  REPORT_STATUS_META.closed,
  REPORT_STATUS_META.expired,
];

export function isActiveReportStatus(status: ReportStatus): boolean {
  return REPORT_STATUS_META[status].isActive;
}

export function isReportOwnedByUser(
  report: LostFoundReport,
  userId?: string,
  fullName?: string
): boolean {
  if (userId && report.reporterId && report.reporterId === userId) {
    return true;
  }
  if (
    fullName &&
    report.reporterName.trim().toLowerCase() === fullName.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}
