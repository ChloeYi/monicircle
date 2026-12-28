import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * 결제 화면(/paywall)을 흐름 중간중간 띄운다 (2026-12-28).
 *
 * - 로그인한 사람 중 실제 구독을 안 한 사람에게만 (무료체험 중이어도 띄운다).
 * - 같은 계기(key)로는 하루에 한 번까지.
 * - 어떤 계기든 직전 노출 후 10분 안에는 다시 안 띄운다 — 연달아 뜨면 짜증난다.
 */
const PREFIX = '@monicircle/paywallNudge/';
const LAST_ANY = PREFIX + 'lastAny';
const PER_KEY_COOLDOWN = 24 * 60 * 60 * 1000;
const GLOBAL_GAP = 10 * 60 * 1000;

// 같은 순간에 두 번 불리면(화면 재렌더 등) AsyncStorage 기록 전에 둘 다
// 통과해서 결제 화면이 두 겹으로 떴다. 한 번에 하나만 처리한다.
let inFlight = false;

export type NudgeKey = 'home' | 'sampleProof' | 'circleCreated' | 'proofUploaded';

export async function maybeShowPaywall(
  router: { push: (href: any) => void },
  key: NudgeKey,
  opts: { signedIn: boolean; subscribed: boolean },
): Promise<boolean> {
  if (!opts.signedIn || opts.subscribed) return false;
  if (inFlight) return false;
  inFlight = true;
  try {
    const now = Date.now();
    const [lastKey, lastAny] = await Promise.all([
      AsyncStorage.getItem(PREFIX + key),
      AsyncStorage.getItem(LAST_ANY),
    ]);
    if (lastKey && now - Number(lastKey) < PER_KEY_COOLDOWN) return false;
    if (lastAny && now - Number(lastAny) < GLOBAL_GAP) return false;
    await Promise.all([
      AsyncStorage.setItem(PREFIX + key, String(now)),
      AsyncStorage.setItem(LAST_ANY, String(now)),
    ]);
    router.push('/paywall' as any);
    return true;
  } catch {
    return false;
  } finally {
    inFlight = false;
  }
}
