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
  Messages: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  ReportDetail: { reportId: string };
  ReviewReport: { draft: CreateReportInput };
  ChatThread: { conversationId: string };
  Matches: undefined;
  Notifications: undefined;
  NotificationSettings: undefined;
  MyReports: { initialFilter?: 'all' | 'active' | 'recovered' } | undefined;
  SavedReports: undefined;
  AccountSettings: undefined;
  SafetyCenter: undefined;
  AdminDashboard: undefined;
  DesignSystem: undefined;
};
