import React, { useEffect, useState } from 'react';
import { LogBox, Platform } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/context/auth';
import { ThemeProvider } from '@/context/theme';
import { LanguageProvider, useLanguage } from '@/context/language';
import { TourProvider } from '@/context/tour';
import { SubscriptionProvider } from '@/context/subscription';
import TourOverlay from '@/components/TourOverlay';

export { ErrorBoundary } from 'expo-router';

// Where the router falls back when no route is given. 2026-12-15: sign-up is
// no longer required to browse -- a fresh launch signs in anonymously
// (context/auth.tsx) and lands straight on the tabs. The intro animation and
// 3-slide onboarding are still built and routable (/intro, /onboarding), just
// no longer shown automatically.
export const unstable_settings = { anchor: '(tabs)' };

// react-native-iap has no StoreKit/Play Billing to talk to on web or in Expo
// Go, so it logs a red error box in dev. Purchases are native-only by design --
// hide that one dev warning so the preview stays clean. (Production builds have
// no LogBox at all, so this changes nothing for users.)
LogBox.ignoreLogs([/\[RN-IAP\]/, 'react-native-iap']);

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <SubscriptionProvider>
          <TourProvider>
            <RemountOnLanguageChange>
              <RootNavigator />
              <TourOverlay />
            </RemountOnLanguageChange>
          </TourProvider>
          </SubscriptionProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

/**
 * t() 는 i18n.locale 을 그때그때 읽는 평범한 함수라, 언어를 바꿔도 React 는
 * 문자열이 달라진 걸 모른다. 그래서 프로필에서 EN/한국어를 눌러도 탭 바만
 * 바뀌고 이미 그려진 화면은 예전 언어 그대로 남아 있었다.
 *
 * 키를 언어로 두어 화면 트리만 다시 마운트한다. AuthProvider 바깥이 아니라
 * 안쪽에 두는 이유는, 위에 두면 언어를 바꿀 때마다 로그인 상태까지 다시
 * 평가되기 때문이다.
 */
function RemountOnLanguageChange({ children }: { children: React.ReactNode }) {
  const { lang } = useLanguage();
  return <React.Fragment key={lang}>{children}</React.Fragment>;
}

function RootNavigator() {
  const { state } = useAuth();
  // Each weight is its own family: Android will not synthesise a bold face
  // for a custom font, so components/AppText maps fontWeight to these names.
  const [fontsLoaded] = useFonts({
    'Pretendard-Regular': require('../assets/fonts/Pretendard-Regular.otf'),
    'Pretendard-Medium': require('../assets/fonts/Pretendard-Medium.otf'),
    'Pretendard-SemiBold': require('../assets/fonts/Pretendard-SemiBold.otf'),
    'Pretendard-Bold': require('../assets/fonts/Pretendard-Bold.otf'),
  });

  useEffect(() => {
    if (state.status !== 'loading' && fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [state.status, fontsLoaded]);

  if (state.status === 'loading' || !fontsLoaded) return null;

  // Guests (anonymous, auto signed-in) browse the tabs just like signed-in
  // users; only specific actions (creating/joining a circle) gate on a real
  // account. 'needs-profile' still routes through the (auth) group below.
  const isAuthed = state.status === 'authenticated' || state.status === 'guest';

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isAuthed}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="group" options={{ headerShown: false }} />
        <Stack.Screen name="member" options={{ headerShown: false }} />
        <Stack.Screen name="discover" options={{ headerShown: false }} />
        <Stack.Screen name="faq" options={{ headerShown: false }} />
        <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!isAuthed}>
        {/* Only reached for 'needs-profile' (signed in for real, profile not
            done yet) or 'unauthenticated' (anonymous sign-in itself failed). */}
        <Stack.Screen name="intro" options={{ animation: 'none' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'none' }} />
      </Stack.Protected>
      {/* Registered unconditionally (not inside either Protected block) so a
          guest -- who IS "isAuthed" via the anonymous session -- can still be
          pushed here deliberately when an action (create/join a circle)
          needs a real account. */}
      <Stack.Screen name="(auth)" />
    </Stack>
  );
}
