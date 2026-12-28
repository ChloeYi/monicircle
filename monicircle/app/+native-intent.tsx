/**
 * 유니버설 링크(https://monicircle.web.app/...)로 앱이 열릴 때 웹 주소를 앱 화면 경로로 바꾼다.
 *
 * 초대 링크는 웹 기준이라 /app/group/join/<id> 모양인데, 앱 안의 화면은
 * /group/join/<id> 이다. 예전 링크(/invite?g=<id>)도 같은 화면으로 보낸다.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    // 앱 자체 스킴(monicircle://, 구글 로그인 등)은 건드리지 않는다.
    const isWeb = path.startsWith('/') || /^https?:\/\/monicircle\.web\.app/.test(path);
    if (!isWeb) return path;
    const url = new URL(path, 'https://monicircle.web.app');
    const join = url.pathname.match(/^\/app\/group\/join\/([^/]+)/);
    if (join) return `/group/join/${join[1]}`;
    if (url.pathname.startsWith('/invite')) {
      const g = url.searchParams.get('g');
      return g ? `/group/join/${encodeURIComponent(g)}` : '/';
    }
    if (url.pathname.startsWith('/app/')) return url.pathname.slice(4);
    return path;
  } catch {
    return path;
  }
}
