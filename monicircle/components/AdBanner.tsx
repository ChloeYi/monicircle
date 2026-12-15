import { useEffect } from 'react'
import { Platform, View } from 'react-native'
import { useSubscription } from '@/context/subscription'

// Google 공식 테스트 배너 ID (개발 중엔 항상 이걸 써야 함 — 실제 ID로 테스트 클릭 시 계정 정지됨).
// 플랫폼마다 테스트 ID가 다르다.
const TEST_BANNER = Platform.select({
  ios: 'ca-app-pub-3940256099942544/2934735716',
  default: 'ca-app-pub-3940256099942544/6300978111',
}) as string
// AdMob 콘솔에서 발급받은 실제 배너 광고단위 ID. iOS 는 "MoniCircle (iOS)" 앱의 "MoniCircle iOS Banner".
const PROD_BANNER = Platform.select({
  ios: 'ca-app-pub-3664085412765149/9945280845',
  default: 'ca-app-pub-3664085412765149/2062800284',
}) as string

let initialized = false

function loadAds(): any {
  try {
    return require('react-native-google-mobile-ads')
  } catch {
    return null
  }
}

/**
 * 홈 화면 하단 배너. 네이티브 전용 모듈이라 웹에서는 아무것도 렌더하지 않고,
 * 패키지가 아직 설치/빌드 안 된 환경에서는 require가 실패해도 조용히 null 반환.
 */
export default function AdBanner() {
  const { isPro } = useSubscription()

  const ads = loadAds()

  useEffect(() => {
    try {
      if (ads && !initialized) {
        initialized = true
        ads.default().initialize().catch(() => {})
      }
    } catch {
      // 네이티브 광고 모듈이 없는 빌드(예: 광고 추가 전 개발 빌드)에서 조용히 무시
    }
  }, [ads])

  if (isPro) return null
  if (!ads) return null

  const { BannerAd, BannerAdSize } = ads
  if (!BannerAd || !BannerAdSize) return null
  const unitId = __DEV__ ? TEST_BANNER : PROD_BANNER

  return (
    <View style={{ alignItems: 'center', marginTop: 12 }}>
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        // 맞춤형 광고를 쓰지 않는다. 추적 허용 팝업(ATT)을 띄우지 않으므로 iOS 에서는
        // 어차피 광고 식별자가 없고, 스토어 개인정보 라벨에도 "추적 안 함"으로 신고했다.
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        onAdFailedToLoad={() => {}}
      />
    </View>
  )
}
