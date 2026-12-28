import React, { useEffect, useState } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText'
import { t } from '@/i18n'
import { Platform } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useAuth } from '@/context/auth'
import { useRouter } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { useTheme } from '../../context/theme';
import { notify, confirmAction } from '@/lib/confirm'
import { authErrorKey, sendPasswordReset } from '@/firebase/auth'
import { FEATURES } from '../../constants/features'
import Svg, { Circle } from 'react-native-svg'

const { height } = Dimensions.get('window')

// 로그인 화면 일러스트용 예시 값. 실제 사용자 데이터가 아니다.
const SAMPLE = ['KM', 'LC', 'JH', 'PJ', 'OH', 'SY']
const SAMPLE_CURRENT = 1
const ORBIT = 200
const ORBIT_R = 76

/**
 * Is Google Sign-In configured for the platform we are running on?
 *
 * Native (Android/iOS) goes through the native Google Sign-In SDK, which is
 * configured with the Firebase "Web client ID" -- Play Services / Apple's
 * SDK match the request against the platform-specific OAuth client
 * (package name + SHA-1 for Android) on Google's side, so only the web
 * client id is ever passed into code. The web platform goes through
 * Firebase's own popup flow (signInWithGoogleWeb) instead and needs no
 * client id here.
 */
function hasGoogleClientId(): boolean {
  if (Platform.OS === 'web') return true
  if (!process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) return false
  if (Platform.OS === 'ios') return !!process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
  return true
}

/**
 * Switched from expo-auth-session's browser-redirect flow to the native
 * Google Sign-In SDK. Google disabled the custom-URI-scheme redirect method
 * for Android OAuth clients by default (Oct 2023 security change), and the
 * Google Cloud console for this client has no option left to re-enable it --
 * the browser-redirect approach is a dead end here. The native SDK talks to
 * Play Services directly and never goes through a redirect URI at all.
 *
 * The package is loaded with require() inside the handlers below, not a
 * static import, so it is never evaluated on web, where it has no native
 * module to load (same reasoning as firebase/notifications.ts).
 */
function GoogleSignInButton({ isLoading, styles }: { isLoading: boolean; styles: any }) {
  const { signInWithGoogle, signInWithGoogleWeb } = useAuth()

  useEffect(() => {
    if (Platform.OS === 'web') return
    const { GoogleSignin } = require('@react-native-google-signin/google-signin')
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
      // iOS 는 네이티브 SDK 가 자기 OAuth 클라이언트를 알아야 한다. 안드로이드는
      // 패키지명 + SHA-1 로 구글이 서버에서 찾아주지만 iOS 에는 그 경로가 없다.
      iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    })
  }, [])

  const handleGoogleLogin = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    if (Platform.OS === 'web') {
      signInWithGoogleWeb().catch((e: any) =>
        notify(t('auth.signInFailed'), e.message)
      )
      return
    }

    try {
      const { GoogleSignin, isSuccessResponse } = require('@react-native-google-signin/google-signin')
      await GoogleSignin.hasPlayServices()
      const result = await GoogleSignin.signIn()
      const idToken = isSuccessResponse(result) ? result.data.idToken : null
      if (!idToken) return // user cancelled
      await signInWithGoogle(idToken)
    } catch (e: any) {
      if (e?.code === 'SIGN_IN_CANCELLED' || e?.code === '12501') return
      notify(t('auth.signInFailed'), e?.message ?? String(e))
    }
  }

  const disabled = isLoading

  return (
    <TouchableOpacity style={[styles.googleBtn, disabled && { opacity: 0.6 }]} onPress={handleGoogleLogin} disabled={disabled} activeOpacity={0.85}>
      <View style={styles.googleIcon}>
        <Text style={styles.googleIconText}>G</Text>
      </View>
      <Text style={styles.googleBtnText}>{t('auth.signInWithGoogle')}</Text>
    </TouchableOpacity>
  )
}

export default function LoginScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      borderRadius: 30,
      overflow: 'hidden',
    },
    inner: {
      flexGrow: 1,
      paddingHorizontal: 24,
      justifyContent: 'flex-end',
      paddingTop: 40,
      paddingBottom: 32,
    },
    // The mascot sits centred in whatever space is left above the buttons,
    // rather than pinned to the top with a gap under it.
    logoSection: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logoBox: {
      // 2026-12-17: Chloe asked for the mascot ~2x bigger on first launch.
      width: 320,
      height: 320,
      borderRadius: 160,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
      backgroundColor: colors.surface,
    },
    logoImage: {
      width: 320,
      height: 320,
    },
    logoCircleOuter: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 3,
      borderColor: colors.onPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    logoCircleInner: {
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: colors.onPrimary,
    },
    logoDot: {
      position: 'absolute',
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primaryLighter,
    },
    appName: {
      fontSize: 29,
      fontWeight: '500',
      color: colors.primary,
      letterSpacing: -0.5,
    },
    tagline: {
      fontSize: 17,
      color: colors.textSecondary,
      marginTop: 4,
    },
    illustrationSection: {
      alignItems: 'center',
      justifyContent: 'center',
      height: height * 0.3,
    },
    orbit: {
      width: ORBIT,
      height: ORBIT,
      alignSelf: 'center',
    },
    memberDot: {
      position: 'absolute',
      borderWidth: 1.5,
      alignItems: 'center',
      justifyContent: 'center',
    },
    memberInitials: {
      fontSize: 14,
      fontWeight: '500',
    },
    circlePotBox: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: ORBIT / 2 - 24,
      alignItems: 'center',
    },
    circlePotAmount: {
      fontSize: 23,
      fontWeight: '600',
      color: colors.text,
      letterSpacing: -0.5,
    },
    circlePotLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.primary,
      marginTop: 3,
    },
    buttonSection: {
      gap: 12,
    },
    googleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 14,
      gap: 10,
    },
    googleIcon: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: '#4285F4',
      alignItems: 'center',
      justifyContent: 'center',
    },
    googleIconText: {
      color: '#fff',
      fontSize: 15,
      fontWeight: '600',
    },
    googleBtnText: {
      fontSize: 17,
      fontWeight: '500',
      color: colors.text,
    },
    guestBtn: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 14,
      marginBottom: 12,
    },
    guestBtnText: {
      fontSize: 17,
      fontWeight: '600',
      color: colors.primary,
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 16,
      marginBottom: 12,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: colors.border,
    },
    dividerText: {
      marginHorizontal: 12,
      fontSize: 15,
      color: colors.textLight,
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 17,
      color: colors.text,
      marginBottom: 8,
    },
    emailBtn: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    emailBtnText: {
      color: colors.onPrimary,
      fontSize: 17,
      fontWeight: '600',
    },
    modeTabs: {
      flexDirection: 'row',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 4,
      marginBottom: 10,
    },
    modeTab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
    modeTabActive: { backgroundColor: colors.primary },
    modeTabText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
    modeTabTextActive: { color: colors.onPrimary },
    linkRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 10,
    },
    linkText: {
      fontSize: 15,
      color: colors.primary,
    },
    appleBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 14,
      gap: 10,
    },
    appleBtnText: {
      fontSize: 17,
      fontWeight: '500',
      color: colors.text,
    },
    emailToggle: {
      alignSelf: 'center',
      paddingVertical: 10,
      paddingHorizontal: 12,
      marginTop: 6,
    },
    emailToggleText: {
      fontSize: 16,
      color: colors.textLight,
      textDecorationLine: 'underline',
    },
    terms: {
      fontSize: 14,
      color: colors.textLight,
      textAlign: 'center',
      lineHeight: 16,
      marginTop: 4,
    },
    termsLink: {
      color: colors.primary,
    },
  })

  const { state, signInWithEmail, signUpWithEmail, signInWithApple, continueAsGuest } = useAuth()
  const isLoading = state.status === 'loading'
  const googleConfigured = hasGoogleClientId()

  // 이메일 + 비밀번호 경로. 구글 계정이 없거나 쓰고 싶지 않은 사람을 위한 것이고,
  // 스토어 검토자가 쓸 계정을 만들어 줄 수단이기도 하다.
  // 2026-12-28: 처음 온 사람이 대부분이라 가입 탭이 기본. 탭 두 개로 지금 뭘 하는지 바로 보이게.
  const [mode, setMode] = useState<'signin' | 'signup'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  // Hidden until tapped -- the guest/Google/Apple buttons are the main path.
  const [showEmail, setShowEmail] = useState(false)

  const handleEmailSubmit = async () => {
    if (busy) return
    if (!email.trim()) { notify(t('auth.signInFailed'), t('auth.enterEmailFirst')); return }
    if (!password) { notify(t('auth.signInFailed'), t('auth.errMissingPassword')); return }
    setBusy(true)
    try {
      if (mode === 'signin') await signInWithEmail(email, password)
      else await signUpWithEmail(email, password)
    } catch (e: any) {
      const code = e?.code
      // 2026-12-28: 처음 온 사람이 '가입' 대신 파란 로그인 버튼을 누르면 그냥
      // "틀렸다"만 나와서 막혔다. 계정이 없을 수 있는 오류면 바로 가입을 권한다.
      if (mode === 'signin' && (code === 'auth/invalid-credential' || code === 'auth/user-not-found')) {
        confirmAction(
          t('auth.signUpInsteadTitle'),
          t('auth.signUpInsteadBody'),
          async () => {
            setBusy(true)
            try {
              await signUpWithEmail(email, password)
            } catch (e2: any) {
              notify(t('auth.signInFailed'), t(authErrorKey(e2)))
            } finally {
              setBusy(false)
            }
          },
          { confirmLabel: t('auth.signUpInsteadCta') },
        )
      } else {
        notify(t('auth.signInFailed'), t(authErrorKey(e)))
      }
    } finally {
      setBusy(false)
    }
  }

  const handlePasswordReset = async () => {
    if (!email.trim()) { notify(t('auth.signInFailed'), t('auth.enterEmailFirst')); return }
    try {
      await sendPasswordReset(email)
      notify(t('auth.resetSentTitle'), t('auth.resetSentBody', { email: email.trim() }))
    } catch (e: any) {
      notify(t('auth.signInFailed'), t(authErrorKey(e)))
    }
  }

  // Apple 로그인은 iOS 에서만 보인다. 사용자가 시트를 닫으면 오류가 아니다.
  const handleAppleLogin = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    try {
      await signInWithApple()
    } catch (e: any) {
      if (e?.code === 'ERR_REQUEST_CANCELED') return
      notify(t('auth.signInFailed'), e?.message ?? String(e))
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      {/* 2026-12-28: 이메일 칸을 열면 내용이 화면보다 길어져 마스코트와 맨 위
          버튼이 겹쳤다. 스크롤되게 하고, 키보드가 올라오면 위로 밀어 준다. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        <View style={styles.logoSection}>
          {/* 이메일 칸이 열리면 마스코트를 줄여서 버튼이 들어갈 자리를 만든다. */}
          <View style={[styles.logoBox, showEmail && { width: 120, height: 120, borderRadius: 60 }]}>
            <Image source={require('@/assets/images/icon.png')} style={[styles.logoImage, showEmail && { width: 120, height: 120 }]} resizeMode="cover" />
          </View>
          <Text style={styles.appName}>{t('app.name')}</Text>
          <Text style={styles.tagline}>{t('app.tagline')}</Text>
        </View>

        <View style={styles.buttonSection}>
          <TouchableOpacity
            style={styles.guestBtn}
            onPress={async () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              // 로그아웃 직후처럼 상태가 'unauthenticated'일 때는 (tabs)가 보호된
              // 라우트 밖이라 router.replace만으로는 들어가지지 않는다 — 실제로
              // 익명 로그인을 해서 'guest' 상태로 바꾼 뒤에 이동한다.
              await continueAsGuest().catch(() => {})
              router.replace('/(tabs)')
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.guestBtnText}>{t('auth.continueAsGuest')}</Text>
          </TouchableOpacity>

          {googleConfigured ? (
            <GoogleSignInButton isLoading={isLoading} styles={styles} />
          ) : (
            <>
              <TouchableOpacity style={[styles.googleBtn, { opacity: 0.6 }]} disabled activeOpacity={1}>
                <View style={styles.googleIcon}>
                  <Text style={styles.googleIconText}>G</Text>
                </View>
                <Text style={styles.googleBtnText}>{t('auth.signInWithGoogle')}</Text>
              </TouchableOpacity>
              <Text style={styles.terms}>{t('auth.signInUnavailable')}</Text>
            </>
          )}

          {FEATURES.appleSignIn && Platform.OS === 'ios' && (
            <TouchableOpacity
              style={styles.appleBtn}
              onPress={handleAppleLogin}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="apple" size={20} color={colors.text} />
              <Text style={styles.appleBtnText}>{t('auth.signInWithApple')}</Text>
            </TouchableOpacity>
          )}

          {/* Email/password is the fallback, not the first thing you see: the
              three one-tap options sit up top and this opens only on request. */}
          {showEmail ? (
            <>
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>{t('auth.orDivider')}</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.modeTabs}>
              {(['signup', 'signin'] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.modeTab, mode === m && styles.modeTabActive]}
                  onPress={() => setMode(m)}
                  activeOpacity={0.85}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === m }}
                >
                  <Text style={[styles.modeTabText, mode === m && styles.modeTabTextActive]}>
                    {m === 'signup' ? t('auth.tabSignUp') : t('auth.tabSignIn')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder={t('auth.email')}
              placeholderTextColor={colors.textLight}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              editable={!busy}
            />
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder={t('auth.password')}
              placeholderTextColor={colors.textLight}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              editable={!busy}
              onSubmitEditing={handleEmailSubmit}
            />
            <TouchableOpacity
              style={[styles.emailBtn, busy && { opacity: 0.6 }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                handleEmailSubmit()
              }}
              disabled={busy}
              activeOpacity={0.85}
            >
              {busy
                ? <ActivityIndicator color={colors.onPrimary} />
                : <Text style={styles.emailBtnText}>
                    {mode === 'signin' ? t('auth.signInEmail') : t('auth.signUpEmail')}
                  </Text>}
            </TouchableOpacity>

            <View style={styles.linkRow}>
              {mode === 'signin' && (
                <TouchableOpacity onPress={handlePasswordReset}>
                  <Text style={styles.linkText}>{t('auth.forgot')}</Text>
                </TouchableOpacity>
              )}
            </View>
            </>
          ) : (
            <TouchableOpacity
              style={styles.emailToggle}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                setShowEmail(true)
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.emailToggleText}>{t('auth.emailContinue')}</Text>
            </TouchableOpacity>
          )}

          <Text style={styles.terms}>
            {t('auth.agreePrefix')}
            <Text style={styles.termsLink}>{t('auth.terms')}</Text>
            {t('auth.agreeMid')}
            <Text style={styles.termsLink}>{t('auth.privacy')}</Text>
          </Text>
        </View>

      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

