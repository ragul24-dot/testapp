import { NavigatorScreenParams } from '@react-navigation/native';
import { CreateReportInput, ReportType } from '../features/reports/types';

export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
};

export type MainTabParamList = {
  Feed: undefined;
  Search: undefined;
  CreateReport: { initialType?: ReportType } | undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  ReportDetail: { reportId: string };
  ReviewReport: { draft: CreateReportInput };
  Notifications: undefined;
  MyReports: { initialFilter?: 'all' | 'open' | 'resolved' } | undefined;
  SavedReports: undefined;
  AccountSettings: undefined;
  DesignSystem: undefined;
};
