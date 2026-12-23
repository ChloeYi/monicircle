import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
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
  continueAsGuest: () => Promise<void>;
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
  // 로그아웃 버튼을 눌렀을 때만 true. onAuthStateChanged 는 fbSignOut() 이후
  // user=null 로 다시 불리는데, 이 플래그가 없으면 아래 분기가 "앱을 막 켰을 때"와
  // 똑같이 처리해서 바로 새 익명 계정을 만들어버린다 — 그러면 로그아웃을 눌러도
  // 화면은 그대로 My Circles 에 남아 있고(게스트로 다시 로그인된 것), 실제로는
  // 전혀 로그아웃되지 않은 것처럼 보인다(Apple 리뷰에서 지적된 버그).
  const signingOutRef = useRef(false);

  async function resolveUserState(user: User | null) {
    if (!user) {
      if (signingOutRef.current) {
        signingOutRef.current = false;
        setState({ status: 'unauthenticated' });
        return;
      }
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
    signingOutRef.current = true;
    await fbSignOut();
    // onAuthStateChanged 가 비동기로 날아오므로 여기서도 바로 상태를 바꿔
    // 화면이 즉시 반응하게 한다. 위의 resolveUserState(null) 분기가 뒤따라와도
    // signingOutRef 덕분에 같은 'unauthenticated' 로만 처리되고 끝난다.
    setState({ status: 'unauthenticated' });
  }

  // 로그인 화면의 "게스트로 둘러보기" 버튼용. 로그아웃 직후 상태는
  // 'unauthenticated'라 (tabs)가 보호된 라우트 밖이라 router.replace 만으로는
  // 들어갈 수 없다 — 여기서 실제로 익명 로그인을 해서 'guest' 상태로 바꿔야 한다.
  async function continueAsGuest() {
    if (state.status === 'guest' || state.status === 'authenticated') return;
    const anonUser = await fbSignInAnonymously();
    setState({ status: 'guest', user: anonUser });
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
      continueAsGuest,
      refreshAuthState,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
