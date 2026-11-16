import React, { useState, useEffect } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
} from 'react-native'
import { Text } from '../../../components/AppText'
import Svg, { Circle, Text as SvgText } from 'react-native-svg'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { colors, tones } from '../../../constants/colors'
import { FEATURES } from '../../../constants/features'
import { useAuth } from '@/context/auth'
import { t, isKorean } from '@/i18n'
import { subscribeGroup, getGroupMembers, getActiveRound, getUserProfile } from '@/firebase/groups'
import { getMyProofForRound, subscribeProofs, type PaymentProof } from '@/firebase/proofs'

const SVG_SIZE = 300
const CX = 150
const CY = 150
const R = 105
const SW = 22

const avatarColors = [tones.blue.bg, tones.green.bg, tones.violet.bg, tones.orange.bg, tones.coral.bg, tones.teal.bg, tones.violet.bg, tones.orange.bg]
const avatarTextColors = [tones.blue.text, tones.green.text, tones.violet.text, tones.orange.text, tones.coral.text, tones.teal.text, tones.violet.text, tones.orange.text]

function RotationCircle({ slots, currentRound, totalRounds, targetTotal, joined }: any) {
  const circumference = 2 * Math.PI * R
  // Arc ends exactly at active member's dot position (index = currentRound - 1).
  // Before the circle starts currentRound is 0, which made this negative --
  // SVG draws a negative dasharray as a solid ring, so clamp at zero.
  const arcLength = Math.max(0, (currentRound - 1) / Math.max(totalRounds, 1)) * circumference
  const isForming = !currentRound
  const count = slots.length || 1

  return (
    <View style={styles.circleWrap}>
      <Svg width={SVG_SIZE} height={SVG_SIZE}>
        {/* Background ring */}
        <Circle cx={CX} cy={CY} r={R} fill="none" stroke={colors.border} strokeWidth={SW} />
        {/* Progress arc — starts at 12 o'clock (strokeDashoffset = circ/4), ends at active member */}
        <Circle
          cx={CX} cy={CY} r={R}
          fill="none"
          stroke={colors.primary}
          strokeWidth={SW}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={circumference / 4}
          strokeLinecap="butt"
        />
        {/* Slots — faint placeholders for empty seats, solid for joined members */}
        {slots.map((s: any, i: number) => {
          const angle = (i / count) * 2 * Math.PI - Math.PI / 2
          const mx = CX + Math.cos(angle) * R
          const my = CY + Math.sin(angle) * R

          // Empty seat — faint dashed placeholder
          if (!s.filled) {
            return (
              <Circle
                key={`empty-${i}`}
                cx={mx} cy={my} r={17}
                fill={colors.surface}
                stroke={colors.textLight}
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
            )
          }

          const isActive = s.status === 'active'
          const isDone = s.status === 'done'
          const dotR = isActive ? 20 : 18
          const dotFill = isActive ? colors.primary : isDone ? colors.primaryLighter : colors.surface
          const dotStroke = isActive ? colors.primary : isDone ? colors.primary : colors.textLight
          const textFill = isActive ? colors.onPrimary : colors.text
          const firstName = (s.name || '').split(' ')[0]
          // Put the name above dots in the top half, below dots in the bottom half
          const nameAbove = Math.sin(angle) < -0.1
          const ny = nameAbove ? my - dotR - 6 : my + dotR + 13
          return (
            <React.Fragment key={`slot-${i}`}>
              <Circle cx={mx} cy={my} r={dotR} fill={dotFill} stroke={dotStroke} strokeWidth={1.5} />
              <SvgText x={mx} y={my + 4} textAnchor="middle" fontSize={11} fontWeight="700" fill={textFill} fontFamily="Pretendard-Bold">
                {s.initials}
              </SvgText>
              {!!firstName && (
                <SvgText x={mx} y={ny} textAnchor="middle" fontSize={9} fontWeight="600" fill={colors.textSecondary} fontFamily="Pretendard-SemiBold">
                  {firstName}
                </SvgText>
              )}
            </React.Fragment>
          )
        })}
        {/* Center label */}
        <SvgText x={CX} y={CY - 8} textAnchor="middle" fontSize={22} fontWeight="500" fill={colors.text} fontFamily="Pretendard-Medium">
          {isForming ? t('group.recruitingShort') : t('group.roundNo', { n: currentRound })}
        </SvgText>
        <SvgText x={CX} y={CY + 18} textAnchor="middle" fontSize={16} fill={colors.textSecondary} fontFamily="Pretendard-Regular">
          {isForming
            ? t('group.joinedOf', { n: joined ?? 0, total: targetTotal })
            : t('group.ofTotal', { n: targetTotal })}
        </SvgText>
      </Svg>
    </View>
  )
}

export default function GroupDetailScreen() {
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
          return { ...m, userName: (profile as any)?.name ?? m.userId }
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

  // Build circle members from turn order
  const circleMembers = members
    .sort((a, b) => (a.turnNumber ?? 99) - (b.turnNumber ?? 99))
    .map((m) => ({
      name: m.userName ?? '',
      initials: m.userName?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) ?? '??',
      turn: m.turnNumber ?? 0,
      status: m.turnNumber < currentRound ? 'done' : m.turnNumber === currentRound ? 'active' : 'upcoming',
    }))

  // Target seats: show all planned slots (faint) so joined members fill in as they're approved
  // Once the circle starts there is exactly one round per joined member,
  // so the orbit has to count those -- not the originally planned size,
  // which made the hero say "1 of 1" while the orbit said "of 8".
  const targetTotal = isForming ? (group?.totalMembers ?? members.length ?? 1) : totalRounds
  const slots = Array.from(
    { length: Math.max(targetTotal, circleMembers.length, 1) },
    (_, i) => (circleMembers[i] ? { ...circleMembers[i], filled: true } : { filled: false }),
  )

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
    <SafeAreaView style={styles.container}>
      <View style={styles.topbar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')}>
          <MaterialCommunityIcons name="arrow-left" size={20} color={colors.textSecondary} />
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
          <RotationCircle slots={slots} currentRound={currentRound} totalRounds={totalRounds || 1} targetTotal={targetTotal} joined={members.length} />
        </View>

        {!isForming && !isRecipientThisRound && (
          <TouchableOpacity
            style={[styles.myPaymentBtn, myProof?.status === 'approved' && styles.myPaymentBtnDone]}
            activeOpacity={0.85}
            onPress={() => router.push(`/member/${id}`)}
          >
            <View style={styles.myPaymentLeft}>
              <View style={styles.myPaymentIcon}>
                <MaterialCommunityIcons
                  name={myProof?.status === 'approved' ? 'check-circle-outline' : 'upload-outline'}
                  size={20}
                  color={myProof?.status === 'approved' ? colors.successText : colors.primary}
                />
              </View>
              <View>
                <Text style={styles.myPaymentTitle}>{t('group.myPaymentTitle')}</Text>
                <Text style={styles.myPaymentSub}>
                  {myProof?.status === 'approved' ? t('group.proofApproved') :
                   myProof?.status === 'pending' ? t('group.proofPending') :
                   myProof?.status === 'rejected' ? t('group.proofRejected') :
                   t('group.proofUpload', { amount: group?.contributionAmount?.toLocaleString() ?? '—', name: recipient })}
                </Text>
              </View>
            </View>
            <View style={[styles.proofBadge,
              !myProof && styles.proofBadgeWarn,
              myProof?.status === 'pending' && styles.proofBadgeWarn,
              myProof?.status === 'approved' && styles.proofBadgeDone,
              myProof?.status === 'rejected' && styles.proofBadgeDanger,
            ]}>
              <Text style={[styles.proofBadgeText, {
                color: myProof?.status === 'approved' ? colors.successText :
                       myProof?.status === 'rejected' ? colors.dangerText : colors.warningText
              }]}>
                {myProof?.status === 'approved' ? t('group.badgePaid') :
                 myProof?.status === 'pending' ? t('group.badgePending') :
                 myProof?.status === 'rejected' ? t('group.badgeRejected') : t('group.badgeDue')}
              </Text>
            </View>
          </TouchableOpacity>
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
  topbarTitle: { fontSize: 15, fontWeight: '500', color: colors.text },
  topbarSub: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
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
  myPaymentTitle: { fontSize: 14, fontWeight: '500', color: colors.text },
  myPaymentSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  proofBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  proofBadgeWarn: { backgroundColor: colors.warningBg },
  proofBadgeDone: { backgroundColor: colors.successBg },
  proofBadgeDanger: { backgroundColor: colors.dangerBg },
  proofBadgeText: { fontSize: 12, fontWeight: '500' },
  heroCard: {
    backgroundColor: colors.primary,
    margin: 16,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  heroLabel: { fontSize: 12, color: colors.primaryLighter, marginBottom: 4 },
  heroAmount: { fontSize: 28, fontWeight: '500', color: colors.onPrimary },
  heroSub: { fontSize: 13, color: colors.primaryLighter, marginTop: 4 },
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
  heroProgress: { fontSize: 12, color: colors.onPrimary, marginTop: 6 },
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
    fontSize: 12,
    fontWeight: '500',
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
  avatarText: { fontSize: 12, fontWeight: '500' },
  payInfo: { flex: 1 },
  payName: { fontSize: 14, fontWeight: '500', color: colors.text },
  payMeta: { fontSize: 12, color: colors.textSecondary },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeSuccess: { backgroundColor: colors.successBg },
  badgeWarn: { backgroundColor: colors.warningBg },
  badgeDanger: { backgroundColor: colors.dangerBg },
  badgeNeutral: { backgroundColor: colors.grayBg },
  badgeText: { fontSize: 12, fontWeight: '500' },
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
  tabLabel: { fontSize: 12, color: colors.textLight },
  tabLabelActive: { color: colors.primary },
})
import Share from 'react-native-share';

const onShare = async () => {
  try {
    const res = await Share.open({
      message: t('share.message', {
        progress: Math.round((currentRound - 1) / totalRounds * 100),
        total: totalShares.toLocaleString()
      }),
      title: group.title,
      url: 'https://monicircle.com', 
    })
    console.log(res)
  } catch (err) {
    console.log(err)
  }
}


      </ScrollView>

      <TouchableOpacity onPress={onShare} style={styles.shareButton}>
        <Text style={styles.shareButtonText}>{t('share.title')}</Text>  
      </TouchableOpacity>

      <View style={styles.tabBar}>

  shareButton: {
    backgroundColor: colors.primaryLighter,
    paddingHorizontal: 16,
    paddingVertical: 10, 
    borderRadius: 8,
    alignSelf: 'center',
    marginBottom: 16
  },
  shareButtonText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: 'bold'
  },
