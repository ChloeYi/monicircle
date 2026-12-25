import React, { useState, useEffect } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../../components/AppText'
import { useRouter, useLocalSearchParams } from 'expo-router'
import RotationOrbit, { type OrbitMember } from '@/components/RotationOrbit'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '../../../context/theme';
import { FEATURES } from '../../../constants/features'
import { useAuth } from '@/context/auth'
import { t, isKorean } from '@/i18n'
import { subscribeGroup, getGroupMembers, getActiveRound, getUserProfile } from '@/firebase/groups'
import { getMyProofForRound, subscribeProofs, type PaymentProof } from '@/firebase/proofs'
import FloatingMascot from '@/components/FloatingMascot'

const SVG_SIZE = 300

export default function GroupDetailScreen() {
  const { colors, tones } = useTheme();
  const avatarColors = [tones.blue.bg, tones.green.bg, tones.violet.bg, tones.orange.bg, tones.coral.bg, tones.teal.bg, tones.violet.bg, tones.orange.bg]
  const avatarTextColors = [tones.blue.text, tones.green.text, tones.violet.text, tones.orange.text, tones.coral.text, tones.teal.text, tones.violet.text, tones.orange.text]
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
    backBtn: { padding: 4 },
    topbarCenter: { flex: 1, alignItems: 'center' },
    topbarTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
    topbarSub: { fontSize: 15, color: colors.textSecondary, marginTop: 1 },
    menuBtn: { padding: 4 },
    myPaymentBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginHorizontal: 16,
      marginBottom: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.primaryLighter,
      borderRadius: 12,
      padding: 12,
    },
    myPaymentLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    myPaymentIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.primaryBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    myPaymentBtnDone: { borderColor: colors.successBg },
    myPaymentTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
    myPaymentSub: { fontSize: 15, color: colors.textSecondary, marginTop: 2 },
    // 샘플 화면("Example circles")의 "My payment" 카드와 같은 모양. 예전엔 한 줄짜리
    // 좁은 행이라 금액도 안 보이고 올리기 버튼도 눈에 안 띄었다.
    payCard: {
      marginHorizontal: 16,
      marginBottom: 12,
      padding: 16,
      borderRadius: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.primary + '33',
    },
    payTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    payRound: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
    payAmount: { fontSize: 28, fontWeight: '700', color: colors.text, marginTop: 2 },
    payBadge: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      alignSelf: 'flex-start',
    },
    payBadgeText: { fontSize: 14, fontWeight: '700' },
    payBtn: {
      marginTop: 14,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
      backgroundColor: colors.primary,
    },
    payBtnText: { fontSize: 16, fontWeight: '700', color: colors.onPrimary },
    payNote: { marginTop: 10, fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
    proofBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
    proofBadgeWarn: { backgroundColor: colors.warningBg },
    proofBadgeDone: { backgroundColor: colors.successBg },
    proofBadgeDanger: { backgroundColor: colors.dangerBg },
    proofBadgeText: { fontSize: 15, fontWeight: '700' },
    heroCard: {
      backgroundColor: colors.primary,
      margin: 16,
      borderRadius: 14,
      padding: 16,
      alignItems: 'center',
      position: 'relative',
    },
    heroLabel: { fontSize: 15, fontWeight: '600', color: colors.onPrimary, marginBottom: 4 },
    heroAmount: { fontSize: 40, fontWeight: '700', color: colors.onPrimary },
    heroSub: { fontSize: 16, fontWeight: '600', color: colors.onPrimary, marginTop: 4 },
    progressBar: {
      width: '100%',
      height: 6,
      backgroundColor: 'rgba(0,0,0,0.2)',
      borderRadius: 3,
      marginTop: 12,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: colors.onPrimary,
      borderRadius: 2,
    },
    heroProgress: { fontSize: 16, fontWeight: '700', color: colors.onPrimary, marginTop: 6 },
    circleSection: {
      alignItems: 'center',
      paddingVertical: 8,
    },
    circleWrap: {
      width: SVG_SIZE,
      height: SVG_SIZE,
      alignSelf: 'center',
    },
    paymentsSection: {
      paddingHorizontal: 16,
      paddingBottom: 16,
      gap: 8,
    },
    sectionLabel: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.textSecondary,
      letterSpacing: 0.5,
    },
    paymentsCard: {
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 12,
    },
    payRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 10,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.borderLight,
    },
    avatar: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    avatarText: { fontSize: 15, fontWeight: '700' },
    payInfo: { flex: 1 },
    payName: { fontSize: 18, fontWeight: '700', color: colors.text },
    payMeta: { fontSize: 16, fontWeight: '600', color: colors.textSecondary },
    badge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 20,
    },
    badgeSuccess: { backgroundColor: colors.successBg },
    badgeWarn: { backgroundColor: colors.warningBg },
    badgeDanger: { backgroundColor: colors.dangerBg },
    badgeNeutral: { backgroundColor: colors.grayBg },
    badgeText: { fontSize: 15, fontWeight: '700' },
    tabBar: {
      flexDirection: 'row',
      borderTopWidth: 0.5,
      borderTopColor: colors.border,
      backgroundColor: colors.surface,
    },
    tabBtn: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 8,
      gap: 2,
    },
    tabLabel: { fontSize: 14, fontWeight: '600', color: colors.textLight },
    tabLabelActive: { color: colors.primary },
  })

  const [activeTab, setActiveTab] = useState('overview')
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state } = useAuth()
  const user = state.status === 'authenticated' ? state.user : null

  const [group, setGroup] = useState<any>(null)
  const [activeRound, setActiveRound] = useState<any>(null)
  const [members, setMembers] = useState<any[]>([])
  const [proofs, setProofs] = useState<PaymentProof[]>([])
  const [myProof, setMyProof] = useState<PaymentProof | null>(null)

  const isOrganizer = user?.uid === group?.gyejuId

  useEffect(() => {
    if (!id) return
    const unsub = subscribeGroup(id, setGroup)
    return unsub
  }, [id])

  useEffect(() => {
    if (!id || !group) return
    getActiveRound(id).then(setActiveRound).catch(() => {})
    getGroupMembers(id).then(async (rawMembers) => {
      const withProfiles = await Promise.all(
        rawMembers.map(async (m: any) => {
          const profile = await getUserProfile(m.userId).catch(() => null)
          // 이름이 없는 멤버(게스트/익명이거나 프로필 미설정)는 예전엔 Firebase uid가
          // 그대로 화면에 노출됐다("cf9nR5XQX8Yj..."). 사람이 읽을 수 있는 라벨로 대체.
          return { ...m, userName: (profile as any)?.name ?? t('group.guestMember') }
        })
      )
      setMembers(withProfiles.filter((m: any) => m.status === 'approved'))
    }).catch(() => {})
  }, [id, group?.status])

  useEffect(() => {
    if (!id) return
    try {
      const unsub = subscribeProofs(id, setProofs)
      return unsub
    } catch { return }
  }, [id])

  useEffect(() => {
    if (!user || !id || !activeRound) return
    getMyProofForRound(id, activeRound.roundNumber, user.uid).then(setMyProof).catch(() => {})
  }, [user, id, activeRound, isOrganizer])

  // A circle that is still recruiting has no round, no recipient and no
  // due date. Rendering the active-round layout against those blanks is what
  // produced "₩0", "Round 1 of 1 · 100% complete" and a day-one "Overdue".
  const isForming = !activeRound
  // Whoever receives this round owes nothing for it.
  const isRecipientThisRound = !!activeRound && activeRound.recipientId === user?.uid
  const plannedTotal = group?.totalMembers ?? members.length
  const totalRounds = isForming ? plannedTotal : members.length
  const currentRound = activeRound?.roundNumber ?? 0
  const recipient = activeRound?.recipientName || t('group.recipientUnknown')
  const dueDate = activeRound?.dueDate?.toDate?.()?.toLocaleDateString(
    isKorean() ? 'ko-KR' : 'en-US',
    { month: 'short', day: 'numeric', year: 'numeric' },
  ) ?? '—'
  const amount = isForming
    ? (group?.contributionAmount ?? 0) * plannedTotal
    : (activeRound?.amount ?? 0)
  const dueAt = activeRound?.dueDate?.toDate?.() ?? null
  const isPastDue = !!dueAt && dueAt.getTime() < Date.now()
  const progress = isForming
    ? (plannedTotal > 0 ? members.length / plannedTotal : 0)
    // Rounds *finished*, not the round in progress: round 1 of 1 used to
    // read 100% complete before anyone had paid anything.
    : (totalRounds > 0 ? (currentRound - 1) / totalRounds : 0)

  // Target seats: show all planned slots (faint) so joined members fill in as they're approved
  // Once the circle starts there is exactly one round per joined member,
  // so the orbit has to count those -- not the originally planned size,
  // which made the hero say "1 of 1" while the orbit said "of 8".
  const targetTotal = isForming ? (group?.totalMembers ?? members.length ?? 1) : totalRounds

  // Pretty ring (same look as the "example circles" preview on the home tab):
  // members placed around a circle, current recipient rotated to the top.
  const orbitMembers: OrbitMember[] = members
    .sort((a, b) => (a.turnNumber ?? 99) - (b.turnNumber ?? 99))
    .map((m) => ({
      id: m.userId,
      initial: m.userName?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) ?? '??',
      turnNumber: m.turnNumber ?? 0,
      isMe: m.userId === user?.uid,
    }))

  // Build payment status rows
  const approvedProofIds = new Set(proofs.filter((p) => p.status === 'approved').map((p) => p.userId))
  const pendingProofIds = new Set(proofs.filter((p) => p.status === 'pending').map((p) => p.userId))
  const paymentRows = members
    .sort((a, b) => (a.turnNumber ?? 99) - (b.turnNumber ?? 99))
    .map((m) => ({
      userId: m.userId,
      name: m.userName,
      initials: m.userName?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) ?? '??',
      turn: m.turnNumber,
      status: approvedProofIds.has(m.userId)
        ? 'paid'
        : pendingProofIds.has(m.userId)
        ? 'pending'
        : isForming || !isPastDue
        ? 'upcoming'
        : 'overdue',
    }))

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.topbar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.topbarCenter}>
          <Text style={styles.topbarTitle}>{group?.title ?? '—'}</Text>
          <Text style={styles.topbarSub}>{t('group.membersCount', { n: members.length })}</Text>
        </View>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => isOrganizer ? router.push(`/group/${id}/members`) : undefined}
        >
          <MaterialCommunityIcons
            name={isOrganizer ? 'account-group-outline' : 'dots-horizontal'}
            size={20}
            color={isOrganizer ? colors.primary : colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <FloatingMascot
            size={46}
            accessory="coin"
            style={{ position: 'absolute', top: -14, right: 10 }}
          />
          <Text style={styles.heroLabel}>
            {isForming ? t('group.expectedPot') : t('group.thisRoundRecipient')}
          </Text>
          <Text style={styles.heroAmount}>₩{amount.toLocaleString()}</Text>
          <Text style={styles.heroSub}>
            {isForming
              ? t('group.recruited', { n: members.length, total: plannedTotal })
              : t('group.dueLine', { name: recipient, date: dueDate })}
          </Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          <Text style={styles.heroProgress}>
            {isForming
              ? t('group.recruitingProgress')
              : t('group.roundProgress', { current: currentRound, total: totalRounds, pct: Math.round(progress * 100) })}
          </Text>
        </View>

        <View style={styles.circleSection}>
          <RotationOrbit
            members={orbitMembers}
            currentRound={currentRound}
            centerSub={isForming ? t('group.recruitingShort') : t('group.ofTotal', { n: targetTotal })}
          />
        </View>

        {!isForming && !isRecipientThisRound && (
          <View style={styles.payCard}>
            <View style={styles.payTop}>
              <FloatingMascot size={48} accessory="coin" />
              <View style={{ flex: 1 }}>
                <Text style={styles.payRound}>
                  {t('group.roundContribution', { n: currentRound })}
                </Text>
                <Text style={styles.payAmount}>
                  ₩{group?.contributionAmount?.toLocaleString() ?? '—'}
                </Text>
              </View>
              <View style={[styles.payBadge,
                !myProof && styles.proofBadgeWarn,
                myProof?.status === 'pending' && styles.proofBadgeWarn,
                myProof?.status === 'approved' && styles.proofBadgeDone,
                myProof?.status === 'rejected' && styles.proofBadgeDanger,
              ]}>
                <Text style={[styles.payBadgeText, {
                  color: myProof?.status === 'approved' ? colors.successText :
                         myProof?.status === 'rejected' ? colors.dangerText : colors.warningText
                }]}>
                  {myProof?.status === 'approved' ? t('group.badgePaid') :
                   myProof?.status === 'pending' ? t('group.badgePending') :
                   myProof?.status === 'rejected' ? t('group.badgeRejected') : t('group.badgeDue')}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.payBtn}
              activeOpacity={0.85}
              onPress={() => router.push(`/member/${id}`)}
            >
              <MaterialCommunityIcons
                name={myProof?.status === 'approved' ? 'check-circle-outline' : 'camera-outline'}
                size={20}
                color={colors.onPrimary}
              />
              <Text style={styles.payBtnText}>
                {myProof ? t('group.myPaymentTitle') : t('payment.uploadPrompt')}
              </Text>
            </TouchableOpacity>

            <Text style={styles.payNote}>
              {myProof?.status === 'approved' ? t('group.proofApproved') :
               myProof?.status === 'pending' ? t('group.proofPending') :
               myProof?.status === 'rejected' ? t('group.proofRejected') :
               t('group.proofUpload', { amount: group?.contributionAmount?.toLocaleString() ?? '—', name: recipient })}
            </Text>
          </View>
        )}

        <View style={styles.paymentsSection}>
          <Text style={styles.sectionLabel}>{t('group.paymentStatus')}</Text>
          <View style={styles.paymentsCard}>
            {paymentRows.map((p, i) => (
              <View key={p.userId} style={[styles.payRow, i === paymentRows.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={[styles.avatar, { backgroundColor: avatarColors[i % avatarColors.length] }]}>
                  <Text style={[styles.avatarText, { color: avatarTextColors[i % avatarTextColors.length] }]}>
                    {p.initials}
                  </Text>
                </View>
                <View style={styles.payInfo}>
                  <Text style={styles.payName}>{p.name}</Text>
                  <Text style={styles.payMeta}>{p.turn ? t('group.turnNo', { n: p.turn }) : t('group.turnPending')}</Text>
                </View>
                <View style={[
                  styles.badge,
                  p.status === 'paid' && styles.badgeSuccess,
                  p.status === 'pending' && styles.badgeWarn,
                  p.status === 'overdue' && styles.badgeDanger,
                  p.status === 'upcoming' && styles.badgeNeutral,
                ]}>
                  <Text style={[
                    styles.badgeText,
                    p.status === 'paid' && { color: colors.successText },
                    p.status === 'pending' && { color: colors.warningText },
                    p.status === 'overdue' && { color: colors.dangerText },
                  ]}>
                    {p.status === 'paid' ? t('group.badgePaid')
                      : p.status === 'pending' ? t('group.badgePending')
                      : p.status === 'upcoming' ? t('group.badgeUpcoming')
                      : t('group.overdue')}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.tabBar}>
        {[
          { id: 'overview', label: t('group.tabOverview'), icon: 'view-dashboard-outline', route: null },
          ...(isOrganizer ? [{ id: 'approve', label: t('group.tabApprove'), icon: 'check-circle-outline', route: `/group/${id}/approvals` }] : []),
          ...(FEATURES.sharedFund ? [{ id: 'spending', label: t('group.tabSpending'), icon: 'receipt-outline', route: `/group/${id}/spending` }] : []),
          { id: 'schedule', label: t('group.tabSchedule'), icon: 'calendar-outline', route: `/group/${id}/schedule` },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={styles.tabBtn}
            onPress={() => {
              if (tab.route) router.push(tab.route as any)
              else setActiveTab(tab.id)
            }}
          >
            <MaterialCommunityIcons
              name={tab.icon as any}
              size={20}
              color={activeTab === tab.id ? colors.primary : colors.textLight}
            />
            <Text style={[styles.tabLabel, activeTab === tab.id && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  )
}

