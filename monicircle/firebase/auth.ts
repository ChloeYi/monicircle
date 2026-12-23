import {
  GoogleAuthProvider,
  OAuthProvider,
  reauthenticateWithCredential,
  revokeAccessToken,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInAnonymously as firebaseSignInAnonymously,
  deleteUser,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, setDoc, getDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { Platform } from 'react-native';
import { auth, db } from './config';

/**
 * 가입 없이 둘러보기용 익명 로그인.
 *
 * 앱 첫 실행 때 사인 없이 바로 탭으로 들어가도록, 로그인 화면을 보여주는 대신
 * 자동으로 이 익명 계정을 만든다. 계모임 만들기/참여하기처럼 실제 신원이
 * 필요한 동작은 화면 쪽에서 user.isAnonymous 를 보고 로그인 화면으로 보낸다.
 */
export async function signInAnonymously() {
  const result = await firebaseSignInAnonymously(auth);
  return result.user;
}

export async function signInWithGoogle(idToken: string) {
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  return result.user;
}

/**
 * Apple 로그인 (iOS 전용).
 *
 * Apple 은 nonce 의 해시(SHA-256)를 받고, Firebase 는 원본 nonce 를 받아
 * 둘이 맞는지 검증한다. 패키지는 웹에서 평가되지 않도록 함수 안에서 require 한다.
 * Firebase 콘솔 Authentication > Sign-in method 에서 'Apple' 공급자가 켜져 있어야 한다.
 */
async function getAppleCredential() {
  const AppleAuthentication = require('expo-apple-authentication');
  const Crypto = require('expo-crypto');
  const rawNonce: string = Crypto.randomUUID();
  const hashedNonce: string = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    rawNonce,
  );
  const apple = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
    nonce: hashedNonce,
  });
  if (!apple.identityToken) throw new Error('apple-no-identity-token');
  const credential = new OAuthProvider('apple.com').credential({
    idToken: apple.identityToken,
    rawNonce,
  });
  return { credential, authorizationCode: apple.authorizationCode as string | null, fullName: apple.fullName };
}

export async function signInWithApple() {
  if (Platform.OS !== 'ios') throw new Error('apple-sign-in-ios-only');
  const { credential, fullName } = await getAppleCredential();
  const result = await signInWithCredential(auth, credential);
  // Apple 은 이름을 최초 로그인 때 한 번만 준다. 프로필에 이름이 없으면 채워 둔다.
  if (!result.user.displayName && fullName?.givenName) {
    const name = [fullName.familyName, fullName.givenName].filter(Boolean).join('');
    await updateProfile(result.user, { displayName: name }).catch(() => {});
  }
  return result.user;
}

export async function signInWithGoogleWeb() {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

/**
 * 이메일 + 비밀번호 로그인.
 *
 * 구글 계정이 없거나 쓰고 싶지 않은 사람을 위한 경로다. Firebase 콘솔의
 * Authentication > Sign-in method 에서 '이메일/비밀번호' 공급자가 켜져 있어야
 * 동작한다.
 */
export async function signUpWithEmail(email: string, password: string) {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function signInWithEmail(email: string, password: string) {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function sendPasswordReset(email: string) {
  await sendPasswordResetEmail(auth, email.trim());
}

/**
 * Firebase 오류 코드를 사람이 읽을 문구 키로 바꾼다. 코드를 그대로 보여주면
 * ("auth/invalid-credential") 무슨 일인지 알 수 없다.
 */
export function authErrorKey(e: any): string {
  const code = typeof e?.code === 'string' ? e.code : '';
  switch (code) {
    case 'auth/invalid-email':            return 'auth.errInvalidEmail';
    case 'auth/missing-password':         return 'auth.errMissingPassword';
    case 'auth/weak-password':            return 'auth.errWeakPassword';
    case 'auth/email-already-in-use':     return 'auth.errEmailInUse';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':       return 'auth.errWrongCredentials';
    case 'auth/too-many-requests':        return 'auth.errTooMany';
    case 'auth/network-request-failed':   return 'auth.errNetwork';
    case 'auth/operation-not-allowed':    return 'auth.errNotEnabled';
    default:                              return 'auth.errGeneric';
  }
}

/**
 * 계정과 프로필을 지운다.
 *
 * 구글 플레이 정책: 앱에서 계정을 만들 수 있으면 앱 안에 계정 삭제 경로가 있어야
 * 한다. 프로필 문서와 로그인 계정을 지우고, 계모임 안의 납입 기록은 남긴다 —
 * 그 기록은 같은 계에 돈을 넣은 다른 사람들의 장부이기도 하다. 전체 삭제를
 * 원하면 안내 페이지의 연락처로 요청할 수 있다.
 *
 * Firebase 는 민감한 작업에 최근 로그인을 요구한다. 오래된 세션이면
 * auth/requires-recent-login 이 돌아오므로 호출부에서 다시 로그인하도록 안내한다.
 */
export async function deleteAccount() {
  const user = auth.currentUser;
  if (!user) throw new Error('not-signed-in');
  // Apple 로 가입한 계정은 App Store 규정상 삭제할 때 Apple 토큰도 취소해야 한다.
  // 취소에 쓸 authorizationCode 는 방금 받은 것만 유효하므로 Apple 로 다시
  // 인증한다 (사용자가 취소하면 삭제도 중단된다).
  const isApple = user.providerData.some((p) => p.providerId === 'apple.com');
  if (isApple && Platform.OS === 'ios') {
    const { credential, authorizationCode } = await getAppleCredential();
    await reauthenticateWithCredential(user, credential);
    if (authorizationCode) await revokeAccessToken(auth, authorizationCode);
  }
  await deleteDoc(doc(db, 'users', user.uid)).catch(() => {
    // 프로필 문서가 이미 없을 수 있다. 계정 삭제는 계속 진행한다.
  });
  await deleteUser(user);
}

export async function signOut() {
  await firebaseSignOut(auth);
}

export async function createOrUpdateUserProfile(
  user: User,
  data: { name: string; phone: string; photoUrl?: string }
) {
  await updateProfile(user, { displayName: data.name, photoURL: data.photoUrl });
  await setDoc(
    doc(db, 'users', user.uid),
    {
      name: data.name,
      phone: data.phone,
      photoUrl: data.photoUrl ?? null,
      email: user.email,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function getUserProfile(uid: string) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function hasCompletedProfile(uid: string): Promise<boolean> {
  const profile = await getUserProfile(uid);
  // Filling in a real name/phone can wait -- the priority right now is
  // getting people past sign-up and into the app (and, eventually, to the
  // paywall), not stalling them on a form. "Skip for now" marks the gate
  // satisfied without the fields, so a returning user isn't sent back here
  // on every launch. They can still fill it in later from their profile.
  return !!((profile?.name && profile?.phone) || profile?.profileSkipped);
}

/** "나중에 할게요" on the profile-setup screen: unblocks the app without a name/phone. */
export async function skipProfileSetup(uid: string) {
  await setDoc(doc(db, 'users', uid), { profileSkipped: true, updatedAt: serverTimestamp() }, { merge: true });
}
