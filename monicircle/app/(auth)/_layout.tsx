import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/auth';

export default function AuthLayout() {
  const { state } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (state.status === 'needs-profile') {
      router.replace('/(auth)/profile-setup');
      return;
    }
    // A guest who was pushed here mid-task (create/join a circle) lands back
    // on that screen once they finish signing in for real -- router.back()
    // returns them to exactly where they left off. A brand-new user who
    // starts here from the default unauthenticated anchor has no history to
    // pop, so router.back() used to be a no-op and left them stranded on
    // this screen after a successful sign-up. replace('/') when there is
    // nothing to go back to instead, which always lands on the home tab.
    if (state.status === 'authenticated') {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    }
  }, [state.status]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="profile-setup" />
    </Stack>
  );
}
