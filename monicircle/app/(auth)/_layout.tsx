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
    // on that screen once they finish signing in for real. A brand-new user
    // who starts here from the default unauthenticated anchor has no history
    // to pop, so this is a no-op for them.
    if (state.status === 'authenticated' && router.canGoBack()) {
      router.back();
    }
  }, [state.status]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="profile-setup" />
    </Stack>
  );
}
