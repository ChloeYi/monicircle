import {
  View,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native'
import { Text } from './AppText'
import { t } from '@/i18n'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { colors } from '@/constants/colors'

// On web the app is served under /app while the marketing landing page lives at
// the site root, so "exit" returns to the landing page. Native builds have no
// landing page, so the button is web-only.
function exitToLanding() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.location.href = '/'
  }
}

export default function BrandHeader({ right }: { right?: React.ReactNode }) {
  return (
    <View style={styles.topbar}>
      <View style={styles.brand}>
        <View style={styles.logoBox}>
          <View style={styles.logoCircleOuter}>
            <View style={styles.logoCircleInner} />
          </View>
          {[0,1,2,3,4,5].map((i) => {
            const angle = (i * 60 - 90) * (Math.PI / 180)
            return (
              <View key={i} style={[styles.logoDot, {
                left: 14 + 8 * Math.cos(angle) - 2,
                top: 14 + 8 * Math.sin(angle) - 2,
              }]} />
            )
          })}
        </View>
        <Text style={styles.title}>{t('app.name')}</Text>
      </View>
      <View style={styles.right}>
        {right}
        {Platform.OS === 'web' && (
          <TouchableOpacity
            onPress={exitToLanding}
            style={styles.exitBtn}
            accessibilityRole="button"
            accessibilityLabel={t('common.exit')}
          >
            <MaterialCommunityIcons name="close" size={22} color={colors.text} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exitBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBox: {
    width: 28,
    height: 28,
    backgroundColor: colors.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoCircleOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoCircleInner: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.onPrimary,
  },
  logoDot: {
    position: 'absolute',
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.onPrimary,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.primary,
    letterSpacing: -0.3,
  },
})
