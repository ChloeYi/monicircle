import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * 기기에 직접 남기는 "내가 만들었거나 참여 신청한 서클" 목록.
 *
 * Firebase 익명 로그인은 재설치·기기 저장공간 정리·OS 업데이트 등으로
 * uid 가 끊길 수 있다 (매우 드물지만 0은 아니다). 그러면 groups 쿼리가
 * gyejuId/memberId 를 새 uid 로 찾아서 예전에 만든 서클이 My Circles 에서
 * 통째로 사라진 것처럼 보인다 -- 데이터가 지워진 건 아니고 "그 uid 로는
 * 더 이상 못 찾을 뿐"이지만, 사용자 입장에선 구분이 안 된다.
 *
 * 그래서 uid 와 별개로, 이 기기가 만들었거나 참여 신청했던 서클 id 를
 * AsyncStorage 에도 직접 적어 둔다. Firestore 규칙상 groups/{id} 는 로그인만
 * 되어 있으면(익명 포함) 누구나 읽을 수 있으므로, uid 가 바뀌어도 이 목록에
 * 있는 id 로 문서를 직접 불러와 My Circles 에 다시 보여줄 수 있다.
 *
 * 주의: 이건 "보이는" 문제의 안전망이다. 승인·결제 상태 변경처럼 쓰기가
 * 필요한 동작은 여전히 Firestore 규칙이 request.auth.uid 로 멤버십을
 * 확인하므로, uid 가 실제로 바뀌면 그 서클에 대한 쓰기 권한은 복구되지
 * 않는다 (다시 로그인/연결 전까지는 읽기 전용으로 보일 수 있음).
 */
const KEY = '@monicircle/localCircleIds';

export async function addLocalCircleId(groupId: string): Promise<void> {
  try {
    const ids = await getLocalCircleIds();
    if (ids.includes(groupId)) return;
    await AsyncStorage.setItem(KEY, JSON.stringify([...ids, groupId]));
  } catch {
    // 기기 저장 실패는 조용히 넘어간다 -- 이건 안전망이지 주 저장소가 아니다.
  }
}

export async function getLocalCircleIds(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** 삭제되거나 더 이상 존재하지 않는 서클 id는 목록에서 걷어낸다. */
export async function removeLocalCircleId(groupId: string): Promise<void> {
  try {
    const ids = await getLocalCircleIds();
    const next = ids.filter((id) => id !== groupId);
    if (next.length === ids.length) return;
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // no-op
  }
}

/** 계정 삭제 시 로컬 캐시 전부 지운다. */
export async function clearLocalCircleIds(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // no-op
  }
}
