import { View, StyleSheet, TouchableOpacity } from 'react-native'
import { Text } from './AppText'
import { useRouter } from 'expo-router'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '@/context/theme'
import { t } from '@/i18n'

// 사람들이 "이거 데모야?"라고 헷갈리지 않도록, 게스트(비로그인) 상태에서는
// 어디서든 "둘러보기 중"이라는 걸 눈에 띄게 알려주고 로그인으로 바로
// 보낼 수 있게 하는 공용 배너. create/join/업로드가 전부 로그인을 요구하게
// 바뀐 뒤로, 게스트가 할 수 있는 건 둘러보기뿐이라는 걸 명확히 한다.
export default function GuestBanner() {
  const { colors } = useTheme()
  const router = useRouter()

  const styles = StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginHorizontal: 16,
      marginTop: 10,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: colors.chipAmberBg ?? '#FFF3D6',
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: colors.chipAmberText ?? '#B8860B',
    },
    badgeText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#fff',
    },
    body: {
      flex: 1,
      fontSize: 13,
      color: colors.text,
    },
    cta: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: colors.primary,
    },
    ctaText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.onPrimary,
    },
  })

  return (
    <View style={styles.bar}>
      <View style={styles.badge}>
        <MaterialCommunityIcons name="eye-outline" size={12} color="#fff" />
        <Text style={styles.badgeText}>{t('home.browsingBadge')}</Text>
      </View>
      <Text style={styles.body} numberOfLines={2}>{t('home.browsingBannerBody')}</Text>
      <TouchableOpacity style={styles.cta} onPress={() => router.push('/(auth)/login' as any)}>
        <Text style={styles.ctaText}>{t('home.browsingCta')}</Text>
      </TouchableOpacity>
    </View>
  )
}
