import { doc, updateDoc } from 'firebase/firestore';
import { Platform } from 'react-native';
import { db } from './config';
import i18n from '@/i18n';

type NotificationsModule = typeof import('expo-notifications');

// expo-notifications is loaded on demand, not at import time.
//
// Expo Go dropped Android remote-push support in SDK 53, and there the module
// throws the moment it is evaluated. Statically importing it took down
// everything downstream -- this file is imported by context/auth, which is
// imported by the auth layout -- so the login screen itself failed to load in
// Expo Go. Loading it inside a try/catch keeps the app running there with push
// simply switched off, while development and production builds, where the
// module loads fine, take the normal path.
//
// The check is the load itself rather than an environment flag on purpose:
// ExecutionEnvironment.StoreClient covers development builds as well as Expo
// Go, so testing against it would wrongly disable push in a dev build.
let notifications: NotificationsModule | null = null;
let loadAttempted = false;

function getNotifications(): NotificationsModule | null {
  if (Platform.OS === 'web') return null;
  if (loadAttempted) return notifications;
  loadAttempted = true;

  try {
    notifications = require('expo-notifications') as NotificationsModule;
    notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch {
    notifications = null;
  }

  return notifications;
}

export async function registerPushToken(userId: string): Promise<void> {
  const Notifications = getNotifications();
  if (!Notifications) return;

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return;

  const tokenData = await Notifications.getExpoPushTokenAsync();
  await updateDoc(doc(db, 'users', userId), {
    expoPushToken: tokenData.data,
    language: i18n.locale?.startsWith('ko') ? 'ko' : 'en',
  });
}

/** Keep the push-notification language in sync with the app language toggle. */
export async function saveLanguage(userId: string, language: 'ko' | 'en'): Promise<void> {
  await updateDoc(doc(db, 'users', userId), { language });
}
