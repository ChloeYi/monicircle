import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/firebase/config';
import {
  signInWithGoogle,
  signInWithGoogleWeb,
  signInWithApple,
  signInWithEmail,
  signUpWithEmail,
  signInAnonymously as fbSignInAnonymously,
  signOut as fbSignOut,
  hasCompletedProfile,
} from '@/firebase/auth';
import { registerPushToken } from '@/firebase/notifications';

type AuthState =
  | { status: 'loading' }
  | { status: 'unauthenticated' }
  | { status: 'guest'; user: User }
  | { status: 'needs-profile'; user: User }
  | { status: 'authenticated'; user: User };

type AuthContextValue = {
  state: AuthState;
  signInWithGoogle: (idToken: string) => Promise<void>;
  signInWithGoogleWeb: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshAuthState: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  async function resolveUserState(user: User | null) {
    if (!user) {
      // 사인 없이 바로 둘러볼 수 있도록, 로그인 화면 대신 자동으로 익명
      // 계정을 만든다. 계모임 만들기/참여하기 같은 진짜 신원이 필요한
      // 동작은 화면 쪽에서 상태가 'guest'인지 보고 로그인으로 보낸다.
      try {
        const anonUser = await fbSignInAnonymously();
        setState({ status: 'guest', user: anonUser });
      } catch {
        setState({ status: 'unauthenticated' });
      }
      return;
    }
    if (user.isAnonymous) {
      setState({ status: 'guest', user });
      return;
    }
    const profileDone = await hasCompletedProfile(user.uid);
    setState(profileDone
      ? { status: 'authenticated', user }
      : { status: 'needs-profile', user }
    );
    if (profileDone) {
      registerPushToken(user.uid).catch(() => {});
    }
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, resolveUserState);
    return unsub;
  }, []);

  async function handleSignInWithGoogle(idToken: string) {
    const user = await signInWithGoogle(idToken);
    await resolveUserState(user);
  }

  async function handleSignInWithGoogleWeb() {
    const user = await signInWithGoogleWeb();
    await resolveUserState(user);
  }

  async function handleSignInWithApple() {
    const user = await signInWithApple();
    await resolveUserState(user);
  }

  async function handleSignInWithEmail(email: string, password: string) {
    const user = await signInWithEmail(email, password);
    await resolveUserState(user);
  }

  async function handleSignUpWithEmail(email: string, password: string) {
    const user = await signUpWithEmail(email, password);
    await resolveUserState(user);
  }

  async function handleSignOut() {
    await fbSignOut();
    setState({ status: 'unauthenticated' });
  }

  async function refreshAuthState() {
    if (auth.currentUser) await resolveUserState(auth.currentUser);
  }

  return (
    <AuthContext.Provider value={{
      state,
      signInWithGoogle: handleSignInWithGoogle,
      signInWithGoogleWeb: handleSignInWithGoogleWeb,
      signInWithApple: handleSignInWithApple,
      signInWithEmail: handleSignInWithEmail,
      signUpWithEmail: handleSignUpWithEmail,
      signOut: handleSignOut,
      refreshAuthState,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
