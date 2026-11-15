import { doc, updateDoc } from 'firebase/firestore';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { db } from './config';
import i18n from '@/i18n';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerPushToken(userId: string): Promise<void> {
  if (Platform.OS === 'web') return;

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
