#!/bin/bash
# 웹 빌드를 public/app 에 넣는다.
#
# 주의: expo export 는 public/ 안의 모든 것을 결과물(dist)로 복사한다. 그런데
# 웹 앱 자체도 public/app 에 들어가므로, public/app 을 둔 채 export 하면
# 결과물이 자기 자신을 한 겹 더 품는다. 반복하면 dist/app/app/app/... 으로
# 불어나 2GB 를 넘긴 적이 있다. 그래서 export 전에 public/ 을 비우고,
# 끝난 뒤 정적 파일을 되돌려 놓는다.
set -euo pipefail
cd "$(dirname "$0")/.."

HOLD="$(mktemp -d)"
trap 'rm -rf "$HOLD"' EXIT

echo "1/4 public/ 비우기 (정적 파일은 잠시 보관)"
rm -rf public/app dist
for f in public/*; do
  [ -e "$f" ] || continue
  mv "$f" "$HOLD/"
done

echo "2/4 웹 export"
CI=1 npx expo export --platform web

echo "3/4 public/app 으로 복사"
cp -r dist public/app

echo "4/4 정적 파일 복원"
for f in "$HOLD"/*; do
  [ -e "$f" ] || continue
  mv "$f" public/
done

rm -rf dist
echo "완료: $(du -sh public | cut -f1) — firebase deploy --only hosting 하면 됨"
