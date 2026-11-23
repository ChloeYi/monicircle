import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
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
