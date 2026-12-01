import * as Device from 'expo-device';
import {
  AndroidImportance,
  getDevicePushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { saveUserFcmToken } from '@/services/authService';

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface PushRegistrationResult {
  registered: boolean;
  token?: string;
  reason?: string;
}

export async function registerForFcmNotifications(
  uid: string
): Promise<PushRegistrationResult> {
  if (Platform.OS === 'web') {
    return { registered: false, reason: 'FCM device tokens are only registered on mobile builds.' };
  }

  if (!Device.isDevice) {
    return {
      registered: false,
      reason: 'Push notifications require a physical Android device.',
    };
  }

  if (Platform.OS === 'android') {
    await setNotificationChannelAsync('califnco-updates', {
      name: 'Califnco Order & Service Updates',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#0284C7',
    });
  }

  const { status: existingStatus } = await getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return { registered: false, reason: 'Notification permission was denied.' };
  }

  try {
    // Retrieves the native FCM registration token on Android when google-services.json is configured
    const devicePushToken = await getDevicePushTokenAsync();
    const token =
      typeof devicePushToken.data === 'string'
        ? devicePushToken.data
        : JSON.stringify(devicePushToken.data);

    if (!token) {
      return { registered: false, reason: 'Empty device push token returned.' };
    }

    await saveUserFcmToken(uid, token);
    return { registered: true, token };
  } catch (err) {
    return {
      registered: false,
      reason:
        err instanceof Error
          ? err.message
          : 'Unable to acquire FCM device token (check google-services.json setup).',
    };
  }
}
