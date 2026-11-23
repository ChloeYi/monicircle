import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  deleteUser,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, setDoc, getDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './config';

export async function signInWithGoogle(idToken: string) {
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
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
  return !!(profile?.name && profile?.phone);
}
