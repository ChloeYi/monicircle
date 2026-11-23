import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/context/auth';
import { LanguageProvider, useLanguage } from '@/context/language';
import { TourProvider } from '@/context/tour';
import TourOverlay from '@/components/TourOverlay';

export { ErrorBoundary } from 'expo-router';

// Where the router falls back when no route is given. Signed-out users
// start at the login screen rather than the intro.
export const unstable_settings = { anchor: '(auth)' };

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <TourProvider>
          <RemountOnLanguageChange>
            <RootNavigator />
            <TourOverlay />
          </RemountOnLanguageChange>
        </TourProvider>
      </AuthProvider>
    </LanguageProvider>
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

  const isAuthed = state.status === 'authenticated';

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isAuthed}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="group" options={{ headerShown: false }} />
        <Stack.Screen name="member" options={{ headerShown: false }} />
        <Stack.Screen name="discover" options={{ headerShown: false }} />
        <Stack.Screen name="faq" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!isAuthed}>
        {/* A signed-out user lands straight on the login screen: it is declared
            first here and named as the anchor above. The intro animation and
            the 3-slide onboarding are still built and routable (/intro,
            /onboarding) -- they are just no longer in the way of signing up.
            To put them back, move "(auth)" below them again and set the
            anchor to "intro". */}
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="intro" options={{ animation: 'none' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'none' }} />
      </Stack.Protected>
    </Stack>
  );
}
