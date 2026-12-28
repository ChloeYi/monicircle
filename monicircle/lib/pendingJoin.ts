import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * 초대 링크로 들어왔는데 아직 로그인 전인 사람의 "참여하려던 서클 id".
 *
 * 처음 가입하는 사람은 로그인 → 프로필 입력을 거치는 동안 참여 화면이
 * 내비게이션에서 빠져버려서(needs-profile 동안 보호 라우트가 내려감)
 * 다 끝나면 홈에 떨어지고 초대가 사라졌다. 여기에 적어 두고, 로그인이
 * 끝나 홈에 오면 참여 화면을 다시 열어 준다.
 */
const KEY = '@monicircle/pendingJoinId';

export async function setPendingJoin(groupId: string): Promise<void> {
  try { await AsyncStorage.setItem(KEY, groupId); } catch {}
}

export async function takePendingJoin(): Promise<string | null> {
  try {
    const id = await AsyncStorage.getItem(KEY);
    if (id) await AsyncStorage.removeItem(KEY);
    return id;
  } catch {
    return null;
  }
}

export async function clearPendingJoin(): Promise<void> {
  try { await AsyncStorage.removeItem(KEY); } catch {}
}
