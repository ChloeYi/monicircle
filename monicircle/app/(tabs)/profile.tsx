import React, { useEffect, useState } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  Image,
  Switch,
  Linking,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { Text } from '../../components/AppText'
import { t } from '@/i18n'
import { confirmAction, notify } from '@/lib/confirm'
import { deleteAccount } from '@/firebase/auth'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '../../context/theme';
import { useAuth } from '@/context/auth'
import BrandHeader from '@/components/BrandHeader'
import { useLanguage } from '@/context/language'
import { getUserProfile } from '@/firebase/auth'
import { getUserGroups } from '@/firebase/groups'
import { saveLanguage } from '@/firebase/notifications'

const PRIVACY_POLICY_URL = 'https://monicircle.web.app/privacy'
const TERMS_OF_SERVICE_URL = 'https://monicircle.web.app/terms'

export default function ProfileScreen() {
  const { colors, mode, setMode } = useTheme();
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scroll: { padding: 16, gap: 16, paddingBottom: 40 },
    profileCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: colors.surface, borderWidth: 0.5, borderColor: colors.border,
      borderRadius: 14, padding: 16,
    },
    guestCard: {
      backgroundColor: colors.primaryBg, borderWidth: 0.5, borderColor: colors.primaryLighter,
      borderRadius: 14, padding: 16, gap: 8,
    },
    guestTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
    guestBody: { fontSize: 14, lineHeight: 20, color: colors.textLight },
    guestCta: {
      marginTop: 4, backgroundColor: colors.primary, borderRadius: 10,
      paddingVertical: 13, alignItems: 'center',
    },
    guestCtaText: { fontSize: 15, fontWeight: '700', color: colors.onPrimary },
    avatarImage: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderColor: colors.primaryLighter },
    avatar: {
      width: 60, height: 60, borderRadius: 30,
      backgroundColor: colors.primaryBg, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    },
    avatarText: { fontSize: 21, fontWeight: '500', color: colors.primary },
    profileInfo: { flex: 1, gap: 3 },
    profileName: { fontSize: 17, fontWeight: '500', color: colors.text },
    profilePhone: { fontSize: 16, color: colors.textSecondary },
    profileEmail: { fontSize: 15, color: colors.textLight },
    statsRow: { flexDirection: 'row', gap: 10 },
    statCard: {
      flex: 1, backgroundColor: colors.surface, borderRadius: 10, padding: 12,
      alignItems: 'center', borderWidth: 0.5, borderColor: colors.border, gap: 4,
    },
    statValue: { fontSize: 21, fontWeight: '500', color: colors.primary },
    statLabel: { fontSize: 14, color: colors.textSecondary },
    sectionLabel: { fontSize: 14, fontWeight: '500', color: colors.textSecondary, letterSpacing: 0.5, marginBottom: -4 },
    menuCard: { backgroundColor: colors.surface, borderWidth: 0.5, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 16 },
    menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: 0.5, borderBottomColor: colors.borderLight },
    menuIcon: { width: 24 },
    menuLabel: { flex: 1, fontSize: 17, color: colors.text },
    langToggle: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    langOption: { fontSize: 16, color: colors.textLight, fontWeight: '500' },
    langOptionActive: { color: colors.primary },
    langDivider: { fontSize: 16, color: colors.textLight },
    logoutBtn: { backgroundColor: colors.surface, borderWidth: 0.5, borderColor: colors.border, borderRadius: 12, padding: 14, alignItems: 'center' },
    deleteBtn: {
      alignItems: 'center',
      paddingVertical: 12,
      marginTop: 4,
    },
    deleteText: {
      fontSize: 15,
      color: colors.textLight,
      textDecorationLine: 'underline',
    },
    logoutText: { fontSize: 17, color: colors.danger },
    version: { fontSize: 15, color: colors.textLight, textAlign: 'center' },
  })

  const { state, signOut } = useAuth()
  const { lang, setLang } = useLanguage()
  const router = useRouter()
  const user = (state.status === 'authenticated' || state.status === 'guest') ? state.user : null
  // 게스트(익명 로그인)는 프로필에 이름·이메일이 없다. 가입/로그인 경로를 여기
  // 말고는 찾을 데가 없어서, 로그인하면 지금 만든 계모임이 그대로 따라온다는
  // 설명과 함께 버튼을 띄운다 (firebase/auth.ts 의 linkOrSignIn 이 uid 를 유지).
  const isGuest = state.status === 'guest'

  const [profile, setProfile] = useState<any>(null)
  const [stats, setStats] = useState({ organizing: 0, member: 0, completed: 0 })

  useEffect(() => {
    if (!user) return
    getUserProfile(user.uid).then(setProfile)
    getUserGroups(user.uid).then((groups: any[]) => {
      setStats({
        organizing: groups.filter((g: any) => g.gyejuId === user.uid && g.status !== 'complete').length,
        member: groups.filter((g: any) => g.gyejuId !== user.uid && g.status !== 'complete').length,
        completed: groups.filter((g: any) => g.status === 'complete').length,
      })
    }).catch(() => {})
  }, [user?.uid])

  const displayName = profile?.name ?? user?.displayName ?? '—'
  const initials = displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
  const photoUrl = user?.photoURL

  const handleLogout = () => {
    // 예전에는 웹에서 window.confirm 을 직접 띄웠다. 문구가 영어로 고정돼 있었고
    // 브라우저 기본 대화상자는 탭을 멈춰 세운다. confirmAction 이 이제 웹에서도
    // 앱 안 모달을 띄우므로 분기할 이유가 없다.
    confirmAction(
      t('profile.signOut'),
      t('profile.signOutConfirm'),
      () => signOut(),
      { confirmLabel: t('profile.signOut'), destructive: true },
    )
  }

  // 구글 플레이는 앱에서 계정을 만들 수 있으면 앱 안에 계정 삭제 경로를 두도록
  // 요구한다. 되돌릴 수 없는 작업이라 무엇이 지워지고 무엇이 남는지 먼저 알린다.
  const handleDeleteAccount = () => {
    confirmAction(
      t('profile.deleteConfirmTitle'),
      t('profile.deleteConfirmBody'),
      async () => {
        try {
          await deleteAccount()
          notify(t('profile.deleteDoneTitle'), t('profile.deleteDoneBody'))
        } catch (e: any) {
          const msg = e?.code === 'auth/requires-recent-login'
            ? t('profile.deleteRecentLogin')
            : (e?.message ?? String(e))
          notify(t('profile.deleteFailed'), msg)
        }
      },
      { confirmLabel: t('profile.deleteAction'), destructive: true },
    )
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <BrandHeader />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        <View style={styles.profileCard}>
          {photoUrl ? (
            <Image source={{ uri: photoUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          )}
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{displayName}</Text>
            {profile?.phone ? <Text style={styles.profilePhone}>{profile.phone}</Text> : null}
            <Text style={styles.profileEmail}>{user?.email ?? '—'}</Text>
          </View>
        </View>

        {isGuest ? (
          <View style={styles.guestCard}>
            <Text style={styles.guestTitle}>{t('profile.guestTitle')}</Text>
            <Text style={styles.guestBody}>{t('profile.guestBody')}</Text>
            <TouchableOpacity
              style={styles.guestCta}
              onPress={() => router.push('/(auth)/login' as any)}
            >
              <Text style={styles.guestCtaText}>{t('profile.guestCta')}</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.organizing}</Text>
            <Text style={styles.statLabel}>{t('profile.statOrganizing')}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.member}</Text>
            <Text style={styles.statLabel}>{t('profile.statMemberOf')}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.completed}</Text>
            <Text style={styles.statLabel}>{t('profile.statCompleted')}</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>{t('profile.settingsLabel')}</Text>
        <View style={styles.menuCard}>
          {/* 알림 설정은 OS 설정 앱의 이 앱 알림 화면으로 보낸다 — 토글을 자체적으로
              들고 있지 않고 OS가 진실의 원천이다. "결제 수단"은 앱에 대응하는
              전역 설정이 없어(결제 수단은 모임 참여 시 모임별로 고르는 값일 뿐)
              눌러도 아무 일도 안 일어나던 죽은 버튼이라 아예 뺐다. */}
          {[
            // 2026-12-28: 결제 화면은 원래 두 번째 모임을 만들 때만 떠서, 무료체험
            // 중엔 아예 볼 길이 없었다. 프로필에서 언제든 열 수 있게 버튼을 둔다.
            { icon: 'crown-outline', label: t('paywall.title'), onPress: () => router.push('/paywall' as any) },
            { icon: 'bell-outline', label: t('profile.notificationSettings'), onPress: () => Linking.openSettings() },
          ].map((item) => (
            <TouchableOpacity key={item.label} style={[styles.menuRow, { borderBottomWidth: 0 }]} onPress={item.onPress}>
              <MaterialCommunityIcons name={item.icon as any} size={20} color={colors.textSecondary} style={styles.menuIcon} />
              <Text style={styles.menuLabel}>{item.label}</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textLight} />
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.menuRow} onPress={() => {
            const next = lang === 'en' ? 'ko' : 'en'
            setLang(next)
            if (user) saveLanguage(user.uid, next).catch(() => {})
          }}>
            <MaterialCommunityIcons name="web" size={20} color={colors.textSecondary} style={styles.menuIcon} />
            <Text style={styles.menuLabel}>{t('profile.language')}</Text>
            <View style={styles.langToggle}>
              <Text style={[styles.langOption, lang === 'en' && styles.langOptionActive]}>EN</Text>
              <Text style={styles.langDivider}>·</Text>
              <Text style={[styles.langOption, lang === 'ko' && styles.langOptionActive]}>한국어</Text>
            </View>
          </TouchableOpacity>
          <View style={[styles.menuRow, { borderBottomWidth: 0 }]}>
            <MaterialCommunityIcons name="theme-light-dark" size={20} color={colors.textSecondary} style={styles.menuIcon} />
            <Text style={styles.menuLabel}>{t('profile.darkMode')}</Text>
            <Switch
              value={mode === 'dark'}
              onValueChange={(v) => setMode(v ? 'dark' : 'light')}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <Text style={styles.sectionLabel}>{t('profile.supportLabel')}</Text>
        <View style={styles.menuCard}>
          {[
            { icon: 'help-circle-outline', label: t('profile.faq'), onPress: () => router.push('/faq') },
            { icon: 'file-document-outline', label: t('profile.termsOfService'), onPress: () => WebBrowser.openBrowserAsync(TERMS_OF_SERVICE_URL) },
            { icon: 'lock-outline', label: t('profile.privacyPolicy'), onPress: () => WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL) },
          ].map((item, i) => (
            <TouchableOpacity key={item.label} style={[styles.menuRow, i === 2 && { borderBottomWidth: 0 }]} onPress={item.onPress}>
              <MaterialCommunityIcons name={item.icon as any} size={20} color={colors.textSecondary} style={styles.menuIcon} />
              <Text style={styles.menuLabel}>{item.label}</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textLight} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.85}>
          <Text style={styles.logoutText}>{t('profile.signOut')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteAccount}>
          <Text style={styles.deleteText}>{t('profile.deleteAccount')}</Text>
        </TouchableOpacity>

        <Text style={styles.version}>{t('profile.version')}</Text>
      </ScrollView>
    </SafeAreaView>
  )
}

