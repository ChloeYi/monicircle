import React, { useEffect, useState } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  TextInput,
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
import { notify } from '@/lib/confirm'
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
      flex: 1,
      paddingHorizontal: 24,
      justifyContent: 'space-between',
      paddingTop: 40,
      paddingBottom: 32,
    },
    logoSection: {
      alignItems: 'center',
    },
    logoBox: {
      // 2026-12-17: Chloe asked for the mascot ~2x bigger on first launch --
      // it was getting lost at 84px. marginBottom trimmed a bit so the
      // bigger mascot doesn't crowd out the illustration below it.
      width: 160,
      height: 160,
      borderRadius: 80,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
      backgroundColor: colors.surface,
    },
    logoImage: {
      width: 160,
      height: 160,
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
      fontSize: 28,
      fontWeight: '500',
      color: colors.primary,
      letterSpacing: -0.5,
    },
    tagline: {
      fontSize: 15,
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
      fontSize: 12,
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
      fontSize: 22,
      fontWeight: '600',
      color: colors.text,
      letterSpacing: -0.5,
    },
    circlePotLabel: {
      fontSize: 13,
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
      fontSize: 13,
      fontWeight: '600',
    },
    googleBtnText: {
      fontSize: 15,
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
      fontSize: 15,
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
      fontSize: 13,
      color: colors.textLight,
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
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
      fontSize: 15,
      fontWeight: '600',
    },
    linkRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 10,
    },
    linkText: {
      fontSize: 13,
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
      fontSize: 15,
      fontWeight: '500',
      color: colors.text,
    },
    terms: {
      fontSize: 12,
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
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const handleEmailSubmit = async () => {
    if (busy) return
    if (!email.trim()) { notify(t('auth.signInFailed'), t('auth.enterEmailFirst')); return }
    if (!password) { notify(t('auth.signInFailed'), t('auth.errMissingPassword')); return }
    setBusy(true)
    try {
      if (mode === 'signin') await signInWithEmail(email, password)
      else await signUpWithEmail(email, password)
    } catch (e: any) {
      notify(t('auth.signInFailed'), t(authErrorKey(e)))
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
      <View style={styles.inner}>

        <View style={styles.logoSection}>
          <View style={styles.logoBox}>
            <Image source={require('@/assets/images/icon.png')} style={styles.logoImage} resizeMode="cover" />
          </View>
          <Text style={styles.appName}>{t('app.name')}</Text>
          <Text style={styles.tagline}>{t('app.tagline')}</Text>
        </View>

        <View style={styles.illustrationSection}>
          {/*
            계가 어떻게 돌아가는지 한 장으로 보여 주는 그림. 앱 안의
            RotationOrbit 과 같은 규칙을 쓴다: 점선 링은 아직 오지 않은 회차,
            굵은 호는 이미 지나간 회차, 이번 차례인 사람만 크게 채워 그린다.
            여기 숫자와 이니셜은 설명용 예시다.
          */}
          <View style={styles.orbit}>
            <Svg width={ORBIT} height={ORBIT} style={StyleSheet.absoluteFill}>
              <Circle
                cx={ORBIT / 2} cy={ORBIT / 2} r={ORBIT_R}
                fill="none" stroke={colors.primaryLighter} strokeWidth={2}
                strokeDasharray="2 6" strokeLinecap="round"
              />
              <Circle
                cx={ORBIT / 2} cy={ORBIT / 2} r={ORBIT_R}
                fill="none" stroke={colors.primary} strokeWidth={4} strokeLinecap="round"
                strokeDasharray={`${(2 * Math.PI * ORBIT_R) / SAMPLE.length} ${2 * Math.PI * ORBIT_R}`}
                transform={`rotate(-90 ${ORBIT / 2} ${ORBIT / 2})`}
              />
            </Svg>

            {SAMPLE.map((initials, i) => {
              const angle = (i * (360 / SAMPLE.length) - 90) * (Math.PI / 180)
              const isCurrent = i === SAMPLE_CURRENT
              const isPast = i < SAMPLE_CURRENT
              const size = isCurrent ? 46 : 34
              return (
                <View
                  key={initials}
                  style={[
                    styles.memberDot,
                    {
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      left: ORBIT / 2 + ORBIT_R * Math.cos(angle) - size / 2,
                      top: ORBIT / 2 + ORBIT_R * Math.sin(angle) - size / 2,
                    },
                    isCurrent
                      ? { backgroundColor: colors.primary, borderColor: colors.primary }
                      : isPast
                      ? { backgroundColor: colors.primaryLighter, borderColor: colors.primary }
                      : { backgroundColor: colors.surface, borderColor: colors.primaryLighter, borderStyle: 'dashed' },
                  ]}
                >
                  <Text
                    style={[
                      styles.memberInitials,
                      isCurrent
                        ? { color: colors.onPrimary, fontSize: 14 }
                        : { color: colors.textSecondary },
                    ]}
                  >
                    {initials}
                  </Text>
                </View>
              )
            })}

            <View style={styles.circlePotBox} pointerEvents="none">
              <Text style={styles.circlePotAmount}>{'\u20A9'}4,000,000</Text>
              <Text style={styles.circlePotLabel}>{t('auth.thisRound')}</Text>
            </View>
          </View>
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

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>{t('auth.orDivider')}</Text>
            <View style={styles.dividerLine} />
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
            <TouchableOpacity onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
              <Text style={styles.linkText}>
                {mode === 'signin' ? t('auth.noAccount') : t('auth.haveAccount')}
              </Text>
            </TouchableOpacity>
            {mode === 'signin' && (
              <TouchableOpacity onPress={handlePasswordReset}>
                <Text style={styles.linkText}>{t('auth.forgot')}</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.terms}>
            {t('auth.agreePrefix')}
            <Text style={styles.termsLink}>{t('auth.terms')}</Text>
            {t('auth.agreeMid')}
            <Text style={styles.termsLink}>{t('auth.privacy')}</Text>
          </Text>
        </View>

      </View>
    </SafeAreaView>
  )
}

