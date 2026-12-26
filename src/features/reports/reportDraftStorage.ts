import AsyncStorage from '@react-native-async-storage/async-storage';
import { ReportDraft, ReportType } from './types';

const DRAFT_KEY_PREFIX = 'findora_report_draft_v2_';

function getDraftKey(type: ReportType, userId?: string): string {
  return `${DRAFT_KEY_PREFIX}${userId ?? 'guest'}_${type}`;
}

export async function saveReportDraft(
  draft: ReportDraft,
  userId?: string
): Promise<void> {
  await AsyncStorage.setItem(
    getDraftKey(draft.type, userId),
    JSON.stringify(draft)
  );
}

export async function loadReportDraft(
  type: ReportType,
  userId?: string
): Promise<ReportDraft | null> {
  const raw = await AsyncStorage.getItem(getDraftKey(type, userId));
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as ReportDraft;
  } catch {
    return null;
  }
}

export async function clearReportDraft(
  type: ReportType,
  userId?: string
): Promise<void> {
  await AsyncStorage.removeItem(getDraftKey(type, userId));
}
