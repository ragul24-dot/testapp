import AsyncStorage from '@react-native-async-storage/async-storage';
import { ReportDraft } from './types';

const DRAFT_KEY_PREFIX = 'findora_report_draft_v1_';

function getDraftKey(userId?: string): string {
  return `${DRAFT_KEY_PREFIX}${userId ?? 'guest'}`;
}

export async function saveReportDraft(
  draft: ReportDraft,
  userId?: string
): Promise<void> {
  await AsyncStorage.setItem(getDraftKey(userId), JSON.stringify(draft));
}

export async function loadReportDraft(
  userId?: string
): Promise<ReportDraft | null> {
  const raw = await AsyncStorage.getItem(getDraftKey(userId));
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as ReportDraft;
  } catch {
    return null;
  }
}

export async function clearReportDraft(userId?: string): Promise<void> {
  await AsyncStorage.removeItem(getDraftKey(userId));
}
