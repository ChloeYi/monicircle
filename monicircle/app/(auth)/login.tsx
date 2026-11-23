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
import { colors } from '../../constants/colors'
import { notify } from '@/lib/confirm'
import { authErrorKey, sendPasswordReset } from '@/firebase/auth'
import { FEATURES } from '../../constants/features'

const { height } = Dimensions.get('window')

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
  return !!process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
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
function GoogleSignInButton({ isLoading }: { isLoading: boolean }) {
  const { signInWithGoogle, signInWithGoogleWeb } = useAuth()

  useEffect(() => {
    if (Platform.OS === 'web') return
    const { GoogleSignin } = require('@react-native-google-signin/google-signin')
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    })
  }, [])

  const handleGoogleLogin = async () => {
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
  const { state, signInWithEmail, signUpWithEmail } = useAuth()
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

  // Not wired up yet. Kept so the button below works the moment Apple Sign In
  // is implemented; hidden until then via FEATURES.appleSignIn.
  const handleAppleLogin = async () => {
    // TODO: implement Apple Sign In
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.inner}>

        <View style={styles.logoSection}>
          <View style={styles.logoBox}>
            <View style={styles.logoCircleOuter}>
              <View style={styles.logoCircleInner} />
            </View>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const angle = (i * 60 - 90) * (Math.PI / 180)
              const r = 20
              const cx = 36
              const cy = 36
              return (
                <View
                  key={i}
                  style={[
                    styles.logoDot,
                    {
                      left: cx + r * Math.cos(angle) - 4,
                      top: cy + r * Math.sin(angle) - 4,
                    },
                  ]}
                />
              )
            })}
          </View>
          <Text style={styles.appName}>{t('app.name')}</Text>
          <Text style={styles.tagline}>{t('app.tagline')}</Text>
        </View>

        <View style={styles.illustrationSection}>
          <View style={styles.circleWrap}>
            {['KM', 'LC', 'JH', 'PJ', 'OH', 'SY'].map((initials, i) => {
              const angle = (i * 60 - 90) * (Math.PI / 180)
              const radius = 80
              const x = Math.cos(angle) * radius
              const y = Math.sin(angle) * radius
              const isActive = i < 2
              return (
                <View
                  key={initials}
                  style={[
                    styles.memberDot,
                    {
                      transform: [{ translateX: x }, { translateY: y }],
                      backgroundColor: isActive ? colors.primary : colors.primaryBg,
                      borderColor: isActive ? colors.primary : colors.primaryLighter,
                    },
                  ]}
                >
                  <Text style={[styles.memberInitials, { color: isActive ? colors.onPrimary : colors.primaryLight }]}>
                    {initials}
                  </Text>
                </View>
              )
            })}
            <View style={styles.circlePotBox}>
              <Text style={styles.circlePotAmount}>₩4,000,000</Text>
              <Text style={styles.circlePotLabel}>{t('auth.thisRound')}</Text>
            </View>
          </View>
        </View>

        <View style={styles.buttonSection}>
          {googleConfigured ? (
            <GoogleSignInButton isLoading={isLoading} />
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
            onPress={handleEmailSubmit}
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

          {FEATURES.appleSignIn && (
            <TouchableOpacity style={styles.appleBtn} onPress={handleAppleLogin} activeOpacity={0.85}>
              <MaterialCommunityIcons name="apple" size={20} color={colors.text} />
              <Text style={styles.appleBtnText}>{t('auth.signInWithApple')}</Text>
            </TouchableOpacity>
          )}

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
    width: 72,
    height: 72,
    backgroundColor: colors.primary,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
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
    height: height * 0.28,
  },
  circleWrap: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 80,
    borderWidth: 2,
    borderColor: colors.primaryLighter,
    backgroundColor: colors.primaryBg,
  },
  memberDot: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInitials: {
    fontSize: 12,
    fontWeight: '500',
  },
  circlePotBox: {
    alignItems: 'center',
  },
  circlePotAmount: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.primary,
  },
  circlePotLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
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
