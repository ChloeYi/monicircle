import { initializeApp, getApps } from 'firebase/app';
import { Platform } from 'react-native';
import { getAuth, initializeAuth } from 'firebase/auth';
// The 'firebase' wrapper package's export map has no react-native condition
// for its auth subpath, so it always resolves to the browser build, which
// (as of this firebase version) does not export getReactNativePersistence --
// that is a widely reported firebase-js-sdk/Metro interaction, not a typo.
// The underlying '@firebase/auth' package DOES declare a react-native
// condition (and the legacy react-native field), pointing at dist/rn/index.js,
// which is where the function actually lives. Importing from there directly
// is the documented workaround.
// tsc resolves this against @firebase/auth's default (browser) type
// declarations, which don't list the function either -- only Metro's
// bundler actually honors the react-native export condition that exposes
// it. The ts-expect-error is for tsc only; the import itself is real.
// @ts-expect-error -- see comment above
import { getReactNativePersistence } from '@firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

/**
 * getAuth(app) alone has no persistence layer on native -- login state lives
 * in memory and is gone the moment the app is killed. Firebase's own web SDK
 * is fine (the browser handles persistence), so only native goes through
 * initializeAuth with AsyncStorage. initializeAuth throws if the auth
 * instance for this app already exists (fast refresh, multiple imports in
 * one JS context), so that case falls back to the existing instance via
 * getAuth instead of treating it as an error.
 */
function createAuth() {
  if (Platform.OS === 'web') return getAuth(app);
  try {
    return initializeAuth(app, {
      persistence: getReactNativePersistence(ReactNativeAsyncStorage),
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = createAuth();
export const db = getFirestore(app);
export const storage = getStorage(app);
