import React, { useState } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text, TextInput } from '../../components/AppText'
import { useAuth } from '@/context/auth'
import { createOrUpdateUserProfile, skipProfileSetup } from '@/firebase/auth'
import { useTheme } from '../../context/theme';
import { t, isKorean } from '@/i18n'
import { notify } from '@/lib/confirm'

const strings = {
  en: {
    title: 'Complete your profile',
    sub: 'This info is shared with your circle members',
    fullName: 'Full name',
    namePlaceholder: 'Enter your real name',
    phone: 'Phone number',
    phonePlaceholder: '+1 (000) 000-0000',
    phoneHint: 'Used so group members know how to reach you',
    payment: 'Preferred payment method',
    paymentHint: 'Shown to your group so they know where to send money',
    complete: 'Complete setup',
    skip: 'Skip for now',
  },
  ko: {
    title: '프로필 설정',
    sub: '모임 멤버들과 공유되는 정보입니다',
    fullName: '이름',
    namePlaceholder: '실명을 입력하세요',
    phone: '전화번호',
    phonePlaceholder: '+82 010-0000-0000',
    phoneHint: '모임 멤버들이 연락할 수 있도록 사용됩니다',
    payment: '선호 결제 방법',
    paymentHint: '그룹 멤버들에게 송금 방법을 알려줍니다',
    complete: '설정 완료',
    skip: '나중에 할게요',
  },
}

export default function ProfileSetupScreen() {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 },
    langToggle: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: colors.primary },
    langText: { fontSize: 15, fontWeight: '500', color: colors.primary },
    inner: { padding: 24, paddingTop: 32, gap: 24 },
    header: { alignItems: 'center', gap: 10 },
    avatarImage: { width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: colors.primaryLighter },
    avatarPlaceholder: {
      width: 80, height: 80, borderRadius: 40,
      backgroundColor: colors.primaryBg, borderWidth: 2, borderColor: colors.primaryLighter,
      alignItems: 'center', justifyContent: 'center',
    },
    avatarInitials: { fontSize: 27, fontWeight: '600', color: colors.primary },
    headerTitle: { fontSize: 21, fontWeight: '600', color: colors.text },
    headerSub: { fontSize: 16, color: colors.textSecondary, textAlign: 'center' },
    form: { gap: 20 },
    fieldWrap: { gap: 6 },
    label: { fontSize: 16, fontWeight: '500', color: colors.text },
    input: {
      backgroundColor: colors.surface, borderWidth: 0.5, borderColor: colors.border,
      borderRadius: 10, padding: 13, fontSize: 17, color: colors.text,
    },
    fieldHint: { fontSize: 14, color: colors.textLight, marginTop: 2 },
    paymentSection: { gap: 8 },
    methodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
    methodPill: {
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
      borderWidth: 0.5, borderColor: colors.border, backgroundColor: colors.surface,
    },
    methodText: { fontSize: 15, color: colors.textSecondary },
    methodPillSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
    methodTextSelected: { color: colors.onPrimary, fontWeight: '500' },
    completeBtn: { backgroundColor: colors.primary, borderRadius: 12, padding: 15, alignItems: 'center', marginTop: 8 },
    completeBtnDisabled: { backgroundColor: colors.grayLight },
    completeBtnText: { fontSize: 17, fontWeight: '500', color: colors.onPrimary },
    skipBtn: { alignItems: 'center', padding: 8 },
    skipBtnText: { fontSize: 16, color: colors.textSecondary, textDecorationLine: 'underline' },
  })

  const { state, refreshAuthState } = useAuth()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [selectedMethod, setSelectedMethod] = useState('')
  const [loading, setLoading] = useState(false)
  // 기기 언어를 기본값으로 쓴다. 'en' 고정이라 한국어 사용자에게도 영어로 떴다.
  const [lang, setLang] = useState<'en' | 'ko'>(isKorean() ? 'ko' : 'en')
  const s = strings[lang]

  const user = state.status === 'needs-profile' ? state.user : null
  const googlePhoto = user?.photoURL

  const initials = name.trim()
    ? name.trim().split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : (user?.email?.[0] ?? '?').toUpperCase()

  const handleComplete = async () => {
    if (!user) return
    setLoading(true)
    try {
      await createOrUpdateUserProfile(user, { name, phone })
      await refreshAuthState()
    } catch (e: any) {
      notify(t('common.error'), e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSkip = async () => {
    if (!user) return
    setLoading(true)
    try {
      // Save whatever they've already typed so it isn't lost, even though
      // it's not required to get past this screen.
      if (name || phone) await createOrUpdateUserProfile(user, { name, phone })
      await skipProfileSetup(user.uid)
      await refreshAuthState()
    } catch (e: any) {
      notify(t('common.error'), e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.langToggle}
          onPress={() => setLang(lang === 'en' ? 'ko' : 'en')}
          activeOpacity={0.7}
        >
          <Text style={styles.langText}>{lang === 'en' ? '한국어' : 'English'}</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.inner} showsVerticalScrollIndicator={false}>

          <View style={styles.header}>
            {googlePhoto ? (
              <Image source={{ uri: googlePhoto }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </View>
            )}
            <Text style={styles.headerTitle}>{s.title}</Text>
            <Text style={styles.headerSub}>{s.sub}</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.fieldWrap}>
              <Text style={styles.label}>{s.fullName}</Text>
              <TextInput
                style={styles.input}
                placeholder={s.namePlaceholder}
                placeholderTextColor={colors.textLight}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.label}>{s.phone}</Text>
              <TextInput
                style={styles.input}
                placeholder={s.phonePlaceholder}
                placeholderTextColor={colors.textLight}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
              <Text style={styles.fieldHint}>{s.phoneHint}</Text>
            </View>

            <View style={styles.paymentSection}>
              <Text style={styles.label}>{s.payment}</Text>
              <Text style={styles.fieldHint}>{s.paymentHint}</Text>
              <View style={styles.methodGrid}>
                {['Kakao Pay', 'Toss', 'Bank transfer', 'Zelle', 'Venmo'].map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.methodPill, selectedMethod === m && styles.methodPillSelected]}
                    onPress={() => setSelectedMethod(m)}
                  >
                    <Text style={[styles.methodText, selectedMethod === m && styles.methodTextSelected]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.completeBtn, (!name || !phone || loading) && styles.completeBtnDisabled]}
            onPress={handleComplete}
            disabled={!name || !phone || loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={colors.onPrimary} />
              : <Text style={styles.completeBtnText}>{s.complete}</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity style={styles.skipBtn} onPress={handleSkip} disabled={loading} activeOpacity={0.7}>
            <Text style={styles.skipBtnText}>{s.skip}</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

