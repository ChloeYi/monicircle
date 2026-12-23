import {
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native'
import { Text } from './AppText'
import { t } from '@/i18n'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '@/context/theme';

// On web the app is served under /app while the marketing landing page lives at
// the site root, so "exit" returns to the landing page. Native builds have no
// landing page, so the button is web-only.
function exitToLanding() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.location.href = '/'
  }
}

export default function BrandHeader({ right }: { right?: React.ReactNode }) {
  const { colors } = useTheme();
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
    // The app icon itself, so the header matches the home screen and the
    // store listing instead of showing a second, different mark.
    logoBox: {
      width: 28,
      height: 28,
      borderRadius: 14,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    logoImage: {
      width: 28,
      height: 28,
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
      fontSize: 18,
      fontWeight: '600',
      color: colors.primary,
      letterSpacing: -0.3,
    },
  })

  return (
    <View style={styles.topbar}>
      <View style={styles.brand}>
        <View style={styles.logoBox}>
          <Image
            source={require('@/assets/images/icon.png')}
            style={styles.logoImage}
            resizeMode="cover"
          />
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

