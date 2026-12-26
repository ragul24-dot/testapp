import { ReportCategory } from '../features/reports/types';

export interface CategoryMeta {
  id: ReportCategory;
  label: string;
  iconName:
    | 'paw-outline'
    | 'key-outline'
    | 'wallet-outline'
    | 'phone-portrait-outline'
    | 'document-text-outline'
    | 'cube-outline';
}

export const REPORT_CATEGORIES: CategoryMeta[] = [
  { id: 'pets', label: 'Pets', iconName: 'paw-outline' },
  { id: 'keys', label: 'Keys', iconName: 'key-outline' },
  { id: 'wallet', label: 'Wallet', iconName: 'wallet-outline' },
  { id: 'electronics', label: 'Electronics', iconName: 'phone-portrait-outline' },
  { id: 'documents', label: 'IDs & Docs', iconName: 'document-text-outline' },
  { id: 'other', label: 'Other', iconName: 'cube-outline' },
];

export function getCategoryMeta(category: ReportCategory): CategoryMeta {
  return (
    REPORT_CATEGORIES.find((item) => item.id === category) ??
    REPORT_CATEGORIES[REPORT_CATEGORIES.length - 1]
  );
}
