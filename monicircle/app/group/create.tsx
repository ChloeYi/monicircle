import React, { useEffect, useState } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text, TextInput } from '../../components/AppText'
import { useRouter } from 'expo-router'
import { useAuth } from '@/context/auth'
import { createGroup, getOwnedGroupCount } from '@/firebase/groups'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import * as Clipboard from 'expo-clipboard'
import { useTheme } from '../../context/theme';
import { useSubscription } from '@/context/subscription'
import { maybeShowPaywall } from '@/lib/paywallNudge'
import DatePickerField from '../../components/DatePickerField'
import Stepper from '../../components/Stepper'
import { FEATURES } from '../../constants/features'
import { t } from '@/i18n'
import { notify } from '@/lib/confirm'
import CircleIcon, { CIRCLE_ICONS } from '@/components/CircleIcon'
import FloatingMascot from '@/components/FloatingMascot'
import { requireLogin } from '@/lib/requireLogin'

const ALL_CATEGORIES = [
  { id: 'friends', label: 'Friends', icon: 'account-group-outline' },
  { id: 'family', label: 'Family', icon: 'home-heart' },
  { id: 'neighbor', label: 'Neighbor', icon: 'home-city-outline' },
  { id: 'church', label: 'Church', icon: 'church' },
  { id: 'work', label: 'Work', icon: 'briefcase-outline' },
  { id: 'study', label: 'Study', icon: 'book-outline' },
  { id: 'other', label: 'Other', icon: 'circle-outline' },
]
const CATEGORIES = ALL_CATEGORIES.filter((c) => FEATURES.neighborCategory || c.id !== 'neighbor')

const GROUP_COLORS: { key: string; swatch: string }[] = [
  { key: 'blue', swatch: '#378ADD' },
  { key: 'teal', swatch: '#00CEC9' },
  { key: 'green', swatch: '#2E7D32' },
  { key: 'orange', swatch: '#FF9800' },
  { key: 'amber', swatch: '#F5A623' },
  { key: 'coral', swatch: '#E17055' },
  { key: 'red', swatch: '#E53935' },
  { key: 'pink', swatch: '#EC4899' },
  { key: 'violet', swatch: '#7E57C2' },
  { key: 'slate', swatch: '#64748B' },
]

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function CreateGroupScreen() {
  const { colors } = useTheme();
  const { isPro, iapAvailable, isSubscribed } = useSubscription();
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    topbar: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    topbarCenter: { flex: 1, alignItems: 'center' },
    topbarTitle: { fontSize: 17, fontWeight: '500', color: colors.text },
    topbarSub: { fontSize: 14, color: colors.textSecondary, marginTop: 1 },
    stepBar: {
      flexDirection: 'row',
      gap: 6,
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.border,
    },
    stepDot: { flex: 1, height: 3, backgroundColor: colors.border, borderRadius: 2 },
    stepDotActive: { backgroundColor: colors.primary },
    scroll: { padding: 16, gap: 20, paddingBottom: 32 },
    fieldWrap: { gap: 6 },
    label: { fontSize: 16, fontWeight: '500', color: colors.text },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 12,
      fontSize: 17,
      color: colors.text,
    },
    fieldHint: { fontSize: 14, color: colors.textLight },
    warningText: { fontSize: 14, color: colors.danger },
    catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    catPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 0.5,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    catPillActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryBg },
    catLabel: { fontSize: 15, color: colors.textSecondary },
    catLabelActive: { color: colors.successText, fontWeight: '500' },
    emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    emojiPill: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    emojiPillActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryBg },
    emojiText: { fontSize: 25 },
    colorRow: { flexDirection: 'row', gap: 12 },
    colorSwatch: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    colorSwatchActive: { borderColor: colors.text },
    colorSwatchInner: { width: 24, height: 24, borderRadius: 12 },
    optGrid: { flexDirection: 'row', gap: 10 },
    optCard: {
      flex: 1,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 12,
      alignItems: 'center',
      backgroundColor: colors.surface,
      gap: 4,
    },
    optCardActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryBg },
    optIcon: { fontSize: 21 },
    optTitle: { fontSize: 16, fontWeight: '500', color: colors.text },
    optTitleActive: { color: colors.successText },
    optSub: { fontSize: 14, color: colors.textSecondary },
    optSubActive: { color: colors.primary },
    daysRow: { flexDirection: 'row', gap: 6 },
    dayPill: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 8,
      borderWidth: 0.5,
      borderColor: colors.border,
      alignItems: 'center',
      backgroundColor: colors.surface,
    },
    dayPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    dayText: { fontSize: 14, color: colors.textSecondary },
    dayTextActive: { color: colors.onPrimary, fontWeight: '500' },
    twoCol: { flexDirection: 'row', gap: 12 },
    potBox: {
      backgroundColor: colors.primaryBg,
      borderRadius: 10,
      padding: 14,
      alignItems: 'center',
      gap: 4,
    },
    potLabel: { fontSize: 14, color: colors.primary },
    potAmount: { fontSize: 23, fontWeight: '500', color: colors.successText },
    summaryCard: {
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 16,
      gap: 12,
    },
    summaryTitle: { fontSize: 17, fontWeight: '500', color: colors.text },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
    summaryLabel: { fontSize: 16, color: colors.textSecondary },
    summaryValue: { fontSize: 16, fontWeight: '500', color: colors.text },
    inviteBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 14,
    },
    inviteIcon: { fontSize: 19 },
    inviteText: { fontSize: 17, color: colors.text },
    nextBtn: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: 15,
      alignItems: 'center',
      marginTop: 8,
    },
    nextBtnDisabled: { backgroundColor: colors.grayLight },
    nextBtnText: { fontSize: 17, fontWeight: '500', color: colors.onPrimary },
  })

  const router = useRouter()
  const { state } = useAuth()

  // 2026-12-25: 돈이 걸린 동작이라 게스트(익명)는 못 들어오게 막는다. 로그인
  // 화면에서 로그인/가입하고 나면 뒤로가기로 여기 다시 돌아올 수 있다.
  // state.status 가 'loading' 인 동안은 아직 판단할 수 없으니 기다린다.
  useEffect(() => {
    if (state.status === 'loading') return;
    requireLogin(state.status, router);
  }, [state.status]);

  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [createdId, setCreatedId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const inviteUrl = createdId
    ? (Platform.OS === 'web' && typeof window !== 'undefined'
        ? `${window.location.origin}/app/group/join/${createdId}`
        : `https://monicircle.web.app/app/group/join/${createdId}`)
    : ''

  async function handleCopyInvite() {
    if (!inviteUrl) return
    try {
      await Clipboard.setStringAsync(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      notify(t('create.copyFailed'), inviteUrl)
    }
  }
  const [form, setForm] = useState({
    title: '',
    category: 'friends',
    emoji: '',
    color: 'blue',
    isPrivate: true,
    cycle: 'monthly',
    paymentDay: '4',
    totalMembers: '8',
    amount: '500000',
    recipientsPerCycle: '1',
    sharedFund: '',
    startDate: '',
    finishDate: '',
    joinDeadline: '',
  })

  const potAmount = parseInt(form.amount || '0') * parseInt(form.totalMembers || '0')
  const update = (key: string, val: string) => setForm((f) => ({ ...f, [key]: val }))

  async function handleCreate() {
    // 2026-12-25: 위 useEffect 가 이미 게스트를 로그인 화면으로 보내지만,
    // 혹시 모를 레이스(막 로그인 화면으로 넘어가는 찰나에 버튼이 눌리는 경우)
    // 대비로 여기서도 한 번 더 막는다.
    if (!requireLogin(state.status, router, { goHomeOnCancel: true })) return
    const user = state.status === 'authenticated' || state.status === 'needs-profile' ? state.user : null
    if (!user) return
    if (iapAvailable && !isPro) {
      const ownedCount = await getOwnedGroupCount(user.uid)
      if (ownedCount >= 1) {
        notify(t('paywall.limitTitle'), t('paywall.limitBody'))
        router.push('/paywall' as any)
        return
      }
    }
    setLoading(true)
    try {
      const now = new Date()
      const start = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
      const deadline = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000)
      const dayNum = parseInt(form.paymentDay) || 4
      const groupId = await createGroup({
        title: form.title,
        category: form.category as any,
        emoji: form.emoji || undefined,
        color: form.color,
        isPublic: !form.isPrivate,
        gyejuId: user.uid,
        contributionAmount: parseInt(form.amount) || 0,
        cycle: form.cycle as 'monthly' | 'weekly',
        recipientsPerCycle: parseInt(form.recipientsPerCycle) || 1,
        paymentDay: dayNum,
        startDate: start,
        joinDeadline: deadline,
        totalMembers: parseInt(form.totalMembers) || 2,
        sharedFundAmount: parseInt(form.sharedFund) || 0,
      })
      // Stay on this screen and reveal the invite link so the organizer can
      // copy it right away; they move on via the "모임으로 이동" button.
      setCreatedId(groupId)
    } catch (e: any) {
      notify(t('common.error'), e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.topbar}>
        <TouchableOpacity hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} onPress={() => {
          // 생성 완료(createdId) 후엔 단계 되돌리기가 아니라 메인(My Circles)으로 나가야
          // 한다. 예전엔 step===3이라 뒤로가기가 폼 2단계로 돌아가 빠져나갈 길이 없었다.
          if (createdId) { router.replace('/(tabs)'); return }
          step > 1 ? setStep(s => s - 1) : (router.canGoBack() ? router.back() : router.replace('/(tabs)'))
        }}>
          <MaterialCommunityIcons
            name={createdId ? 'close' : (step > 1 ? 'arrow-left' : 'close')}
            size={24}
            color={colors.text}
          />
        </TouchableOpacity>
        <View style={styles.topbarCenter}>
          <Text style={styles.topbarTitle}>{t('create.title')}</Text>
          <Text style={styles.topbarSub}>{t('create.stepOf', { step })}</Text>
        </View>
        <FloatingMascot size={30} accessory="coin" style={{ marginRight: -2 }} />
      </View>

      <View style={styles.stepBar}>
        {[1, 2, 3].map((s) => (
          <View key={s} style={[styles.stepDot, s <= step && styles.stepDotActive]} />
        ))}
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {step === 1 && (
            <>
              <View style={styles.fieldWrap}>
                <Text style={styles.label}>{t('create.groupName')}</Text>
                <TextInput
                  style={styles.input}
                  placeholder={t('create.groupNamePlaceholder')}
                  placeholderTextColor={colors.textLight}
                  value={form.title}
                  onChangeText={(v) => update('title', v)}
                />
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>{t('create.category')}</Text>
                <View style={styles.catGrid}>
                  {CATEGORIES.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={[styles.catPill, form.category === c.id && styles.catPillActive]}
                      onPress={() => update('category', c.id)}
                    >
                      <MaterialCommunityIcons name={c.icon as any} size={16} color={form.category === c.id ? colors.onPrimary : colors.primary} />
                      <Text style={[styles.catLabel, form.category === c.id && styles.catLabelActive]}>
                        {t(`categories.${c.id}`)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>{t('create.emoji')}</Text>
                <View style={styles.emojiGrid}>
                  {CIRCLE_ICONS.map((name) => (
                    <TouchableOpacity
                      key={name}
                      style={[styles.emojiPill, form.emoji === name && styles.emojiPillActive]}
                      onPress={() => update('emoji', form.emoji === name ? '' : name)}
                      activeOpacity={0.8}
                    >
                      <CircleIcon
                        name={name}
                        size={26}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>{t('create.color')}</Text>
                <View style={styles.colorRow}>
                  {GROUP_COLORS.map((c) => (
                    <TouchableOpacity
                      key={c.key}
                      style={[styles.colorSwatch, form.color === c.key && styles.colorSwatchActive]}
                      onPress={() => update('color', c.key)}
                    >
                      <View style={[styles.colorSwatchInner, { backgroundColor: c.swatch }]} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {FEATURES.publicGroups && (
              <View style={styles.fieldWrap}>
                <Text style={styles.label}>{t('create.visibility')}</Text>
                <View style={styles.optGrid}>
                  <TouchableOpacity
                    style={[styles.optCard, form.isPrivate && styles.optCardActive]}
                    onPress={() => update('isPrivate', 'true')}
                  >
                    <Text style={styles.optIcon}>🔒</Text>
                    <Text style={[styles.optTitle, form.isPrivate && styles.optTitleActive]}>{t('create.privateTitle')}</Text>
                    <Text style={[styles.optSub, form.isPrivate && styles.optSubActive]}>{t('create.privateSub')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.optCard, !form.isPrivate && styles.optCardActive]}
                    onPress={() => update('isPrivate', '')}
                  >
                    <Text style={styles.optIcon}>🌐</Text>
                    <Text style={[styles.optTitle, !form.isPrivate && styles.optTitleActive]}>{t('create.publicTitle')}</Text>
                    <Text style={[styles.optSub, !form.isPrivate && styles.optSubActive]}>{t('create.publicSub')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <View style={styles.fieldWrap}>
                <Text style={styles.label}>{t('create.cycle')}</Text>
                <View style={styles.optGrid}>
                  <TouchableOpacity
                    style={[styles.optCard, form.cycle === 'monthly' && styles.optCardActive]}
                    onPress={() => update('cycle', 'monthly')}
                  >
                    <Text style={[styles.optTitle, form.cycle === 'monthly' && styles.optTitleActive]}>{t('create.monthly')}</Text>
                    <Text style={[styles.optSub, form.cycle === 'monthly' && styles.optSubActive]}>{t('create.monthlySub')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.optCard, form.cycle === 'weekly' && styles.optCardActive]}
                    onPress={() => update('cycle', 'weekly')}
                  >
                    <Text style={[styles.optTitle, form.cycle === 'weekly' && styles.optTitleActive]}>{t('create.weekly')}</Text>
                    <Text style={[styles.optSub, form.cycle === 'weekly' && styles.optSubActive]}>{t('create.weeklySub')}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>
                  {form.cycle === 'monthly' ? t('create.paymentDayMonthly') : t('create.paymentDayWeekly')}
                </Text>
                {form.cycle === 'monthly' ? (
                  <Stepper
                    value={form.paymentDay}
                    onChange={(v) => update('paymentDay', v)}
                    min={1}
                    max={28}
                    step={1}
                    placeholder={t('create.dayPlaceholder')}
                  />
                ) : (
                  <View style={styles.daysRow}>
                    {DAYS.map((d) => (
                      <TouchableOpacity
                        key={d}
                        style={[styles.dayPill, form.paymentDay === d && styles.dayPillActive]}
                        onPress={() => update('paymentDay', d)}
                      >
                        <Text style={[styles.dayText, form.paymentDay === d && styles.dayTextActive]}>{t(`weekdays.${d.toLowerCase()}`)}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                {form.cycle === 'monthly' && parseInt(form.paymentDay) > 28 && (
                  <Text style={styles.warningText}>{t('create.dayWarning')}</Text>
                )}
              </View>

              <View style={styles.twoCol}>
                <View style={[styles.fieldWrap, { flex: 1 }]}>
                  <Text style={styles.label}>{t('create.totalMembers')}</Text>
                  <Stepper
                    value={form.totalMembers}
                    onChange={(v) => update('totalMembers', v)}
                    min={2}
                    max={99}
                    step={1}
                  />
                </View>
                <View style={[styles.fieldWrap, { flex: 1 }]}>
                  <Text style={styles.label}>{t('create.perPerson')}</Text>
                  <Stepper
                    value={form.amount}
                    onChange={(v) => update('amount', v)}
                    min={0}
                    step={10000}
                  />
                </View>
              </View>

              {potAmount > 0 && (
                <View style={styles.potBox}>
                  <Text style={styles.potLabel}>{t('create.potPerRound')}</Text>
                  <Text style={styles.potAmount}>₩{potAmount.toLocaleString()}</Text>
                </View>
              )}

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>{t('create.finishDate')}</Text>
                <DatePickerField
                  value={form.finishDate}
                  onChange={(v) => update('finishDate', v)}
                  placeholder={t('create.finishDatePlaceholder')}
                />
                {FEATURES.sharedFund && <Text style={styles.fieldHint}>{t('create.sharedFundSplit')}</Text>}
              </View>

              {FEATURES.sharedFund && (
              <View style={styles.fieldWrap}>
                <Text style={styles.label}>{t('create.sharedFundLabel')}</Text>
                <TextInput
                  style={styles.input}
                  placeholder={t('create.sharedFundPlaceholder')}
                  placeholderTextColor={colors.textLight}
                  value={form.sharedFund}
                  onChangeText={(v) => update('sharedFund', v)}
                  keyboardType="number-pad"
                />
              </View>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>{form.title || t('create.summaryDefaultTitle')}</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t('create.totalMembers')}</Text>
                  <Text style={styles.summaryValue}>{form.totalMembers}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t('create.contribution')}</Text>
                  <Text style={styles.summaryValue}>{t('create.perRound', { amount: parseInt(form.amount || '0').toLocaleString() })}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t('create.potPerRound')}</Text>
                  <Text style={[styles.summaryValue, { color: colors.primary }]}>₩{potAmount.toLocaleString()}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t('create.cycle')}</Text>
                  <Text style={styles.summaryValue}>{form.cycle === 'monthly'
                    ? t('create.monthlyDay', { day: form.paymentDay })
                    : t('create.weeklyDay', { day: t(`weekdays.${String(form.paymentDay).toLowerCase()}`) })}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t('create.visibility')}</Text>
                  <Text style={styles.summaryValue}>{form.isPrivate ? t('create.privateBadge') : t('create.publicBadge')}</Text>
                </View>
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.label}>
                  {createdId ? t('create.createdInvite') : t('create.inviteMembers')}
                </Text>
                {createdId ? (
                  <TouchableOpacity style={styles.inviteBox} onPress={handleCopyInvite} activeOpacity={0.8}>
                    <Text style={styles.inviteIcon}>{copied ? '✅' : '🔗'}</Text>
                    <Text style={[styles.inviteText, { flex: 1 }]} numberOfLines={1}>
                      {copied ? t('create.inviteCopied') : inviteUrl}
                    </Text>
                    <MaterialCommunityIcons name="content-copy" size={18} color={colors.primary} />
                  </TouchableOpacity>
                ) : (
                  <View style={styles.inviteBox}>
                    <Text style={styles.inviteIcon}>🔗</Text>
                    <Text style={[styles.inviteText, { flex: 1 }]}>
                      {t('create.inviteHint')}
                    </Text>
                  </View>
                )}
              </View>
            </>
          )}

          <TouchableOpacity
            style={[styles.nextBtn, ((!form.title && step === 1) || loading) && styles.nextBtnDisabled]}
            onPress={() => {
              if (createdId) {
                router.replace(`/group/${createdId}`)
                maybeShowPaywall(router, 'circleCreated', { signedIn: true, subscribed: isSubscribed })
                return
              }
              step < 3 ? setStep(s => s + 1) : handleCreate()
            }}
            disabled={(!form.title && step === 1) || loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={colors.onPrimary} />
              : <Text style={styles.nextBtnText}>{createdId ? t('create.goToGroup') : (step === 3 ? t('create.createCircle') : t('create.next'))}</Text>
            }
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

