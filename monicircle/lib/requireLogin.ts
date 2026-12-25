import { confirmAction } from './confirm';
import { t } from '@/i18n';

/**
 * 돈이 걸린 동작(계모임 만들기·참여하기·영수증 업로드)은 게스트(익명 로그인)로
 * 할 수 없게 막는다. 게스트는 "둘러보기"만 — 예시 서클 구경, 샘플 화면 열람.
 *
 * 2026-12-25 결정: 전에는 게스트도 바로 만들 수 있게 했었는데(2026-12-16 로직),
 * 익명 uid 가 끊기면 데이터가 통째로 안 보이게 되는 문제가 발견돼서 뒤집었다.
 * "demo" 라는 표현은 쓰지 않는다 -- 실제로 동작하는 서비스를 체험만 하는 거라는
 * 느낌을 주기 위해 "둘러보기" 라는 말을 쓴다.
 *
 * 2026-12-26 수정: 안내만 뜨고 무조건 로그인 화면으로 밀어버리던 것을, "더
 * 둘러보기"(그냥 닫고 원래 화면에 남음) / "OK"(로그인 화면으로 이동) 두 버튼
 * 중 사용자가 직접 고르게 바꿨다 — Chloe 결정.
 *
 * status 가 'authenticated' 나 'needs-profile'(실제 계정, 프로필만 아직 안 채움)
 * 이면 통과. 'guest'(익명) 나 'unauthenticated' 면 선택지를 띄운다.
 */
export function requireLogin(
  status: 'loading' | 'unauthenticated' | 'guest' | 'needs-profile' | 'authenticated',
  router: { push: (href: any) => void }
): boolean {
  if (status === 'authenticated' || status === 'needs-profile') return true;
  confirmAction(
    t('auth.signUpRequiredTitle'),
    t('auth.signInRequiredBody'),
    () => router.push('/(auth)/login' as any),
    { cancelLabel: t('auth.browseMoreCta'), confirmLabel: t('common.ok') },
  );
  return false;
}
