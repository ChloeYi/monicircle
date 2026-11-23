/**
 * 웹 전용 AdBanner.
 *
 * react-native-google-mobile-ads 는 네이티브 전용 모듈이라, 웹 번들에 포함되면
 * "Importing native-only module ... codegenNativeComponent" 로 빌드가 깨진다.
 * Metro 는 웹에서 *.web.tsx 를 우선 사용하므로, 이 파일이 있으면 광고 SDK 가
 * 웹 번들에 아예 들어가지 않는다. (useColorScheme.web.ts 와 동일한 패턴)
 */
export default function AdBanner() {
  return null
}
