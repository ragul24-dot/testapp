import { Linking, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  NotificationCategory,
  NotificationPermissionStatus,
  NotificationPreferences,
} from './types';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: true,
    }),
  });
}

export function isCategoryEnabled(
  category: NotificationCategory,
  preferences: NotificationPreferences
): boolean {
  switch (category) {
    case 'new_message':
      return preferences.newMessages;
    case 'report_match':
      return preferences.reportMatches;
    case 'saved_update':
      return preferences.savedReportUpdates;
    case 'status_change':
      return preferences.statusChanges;
    case 'community_response':
      return preferences.communityResponses;
  }
}

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionStatus> {
  if (Platform.OS === 'web') {
    return 'unavailable';
  }

  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) {
      return 'granted';
    }
    if (settings.canAskAgain === false) {
      return 'denied';
    }
    return settings.status === 'denied' ? 'denied' : 'undetermined';
  } catch {
    return 'unavailable';
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermissionStatus> {
  if (Platform.OS === 'web') {
    return 'unavailable';
  }

  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) {
      return 'granted';
    }

    const requested = await Notifications.requestPermissionsAsync();
    if (requested.granted) {
      return 'granted';
    }
    return 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function openDeviceNotificationSettings(): Promise<boolean> {
  try {
    await Linking.openSettings();
    return true;
  } catch {
    return false;
  }
}

export async function triggerLocalNotificationIfPermitted(
  title: string,
  body: string,
  permissionStatus: NotificationPermissionStatus
): Promise<void> {
  if (Platform.OS === 'web' || permissionStatus !== 'granted') {
    return;
  }

  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: null,
    });
  } catch {
    // Graceful no-op when running in environments without native push support
  }
}
