import React, { useRef, useEffect, useState, useCallback } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText'
import { useRouter, useFocusEffect } from 'expo-router'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '../../context/theme';
import { FEATURES } from '../../constants/features'
import { useTour } from '@/context/tour'
import BrandHeader from '@/components/BrandHeader'
import RotationOrbit, { type OrbitMember } from '@/components/RotationOrbit'
import AdBanner from '@/components/AdBanner'
import SafeRender from '@/components/SafeRender'
import { useAuth } from '@/context/auth'
import { t, isKorean } from '@/i18n'
import { getUserGroups, getPublicGroups, getActiveRound, getGroupMembers, getUserProfile } from '@/firebase/groups'
import { calcPotAmount } from '@/firebase/calculations'
import EmptyState, { ILLUSTRATIONS } from '@/components/EmptyState'
import { SAMPLE_CIRCLES } from '@/constants/sampleCircles'
import { useSubscription } from '@/context/subscription'
import { maybeShowPaywall } from '@/lib/paywallNudge'
import { takePendingJoin } from '@/lib/pendingJoin'
import CircleIcon, { isCircleIconName } from '@/components/CircleIcon'
import EmptyCirclesScene from '@/components/EmptyCirclesScene'
import GuestBanner from '@/components/GuestBanner'

const categoryIcon: Record<string, string> = {
  friends: 'account-group-outline',
  family: 'home-heart',
  church: 'church',
  work: 'briefcase-outline',
  study: 'book-outline',
  neighbor: 'home-city-outline',
  other: 'circle-outline',
}

const categoryEmoji: Record<string, string> = {
  friends: '👥',
  family: '👪',
  church: '⛪',
  work: '💼',
  study: '📚',
  neighbor: '🏘️',
  other: '✨',
}

const groupAccentColor: Record<string, string> = {
  blue: '#378ADD',
  teal: '#00CEC9',
  green: '#2E7D32',
  orange: '#FF9800',
  amber: '#F5A623',
  coral: '#E17055',
  red: '#E53935',
  pink: '#EC4899',
  violet: '#7E57C2',
  slate: '#64748B',
}

const won = (n: number) => `₩${Math.round(n).toLocaleString()}`

function toDate(v: any): Date | null {
  if (!v) return null
  if (typeof v.toDate === 'function') return v.toDate()
  const d = new Date(v)
  return isNaN(d.getTime()) ? null : d
}

function daysUntil(d: Date): number {
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const n = new Date()
  const b = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime()
  return Math.round((a - b) / 86400000)
}

function dDayLabel(diff: number): string {
  if (diff === 0) return t('home.dDay')
  return diff > 0 ? `D-${diff}` : `D+${-diff}`
}

function shortDate(d: Date): string {
  return isKorean()
    ? `${d.getMonth() + 1}/${d.getDate()}`
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function ordinal(n: number): string {
  if (isKorean()) return `${n}번째`
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`
}

function initialOf(name: string, isMe: boolean): string {
  if (isMe) return isKorean() ? '나' : 'Me'
  const trimmed = (name ?? '').trim()
  if (!trimmed) return '?'
  return /[가-힣]/.test(trimmed[0]) ? trimmed[0] : trimmed[0].toUpperCase()
}

type Dashboard = {
  groupTitle: string
  orbit: OrbitMember[]
  currentRound: number
  total: number
  isMyTurn: boolean
  recipientName: string
  pot: number
  myTurn: number | null
  nextDue: { diff: number; date: Date; amount: number } | null
}

function GroupCard({ group, onPress, styles, colors, amountText }: { group: any; onPress: () => void; styles: any; colors: any; amountText?: string }) {
  const isForming = group.status === 'forming'
  const isComplete = group.status === 'complete'

  const accent = groupAccentColor[group.color] ?? colors.primary
  return (
    <TouchableOpacity style={styles.groupCard} onPress={onPress} activeOpacity={0.85}>
      <View style={[styles.groupIcon, { backgroundColor: accent + '26' }]}>
        {isCircleIconName(group.emoji) ? (
          <CircleIcon name={group.emoji} size={24} tint={accent} />
        ) : group.emoji ? (
          <Text style={styles.groupIconText}>{group.emoji}</Text>
        ) : (
          <MaterialCommunityIcons name={(categoryIcon[group.category] ?? 'circle-outline') as any} size={22} color={accent} />
        )}
      </View>
      <View style={styles.groupInfo}>
        <Text style={styles.groupTitle}>{group.title}</Text>
        <Text style={styles.groupMeta}>
          {group.members} {t('group.members')} · {amountText ?? won(group.amount)}
        </Text>
        {isForming && group.totalRounds > 0 && (
          <View style={styles.progressWrap}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${Math.min(100, (group.members / group.totalRounds) * 100)}%` }]} />
            </View>
          </View>
        )}
      </View>
      <View style={[styles.badge, isForming || isComplete ? styles.badgeNeutral : styles.badgeActive]}>
        <Text style={[styles.badgeText, { color: isForming || isComplete ? colors.text : colors.primary }]}>
          {isForming ? t('group.forming') : isComplete ? t('group.complete') : t('group.active')}
        </Text>
      </View>
    </TouchableOpacity>
  )
}

function toGroupCardShape(g: any) {
  return {
    id: g.id,
    title: g.title ?? '—',
    category: g.category ?? 'other',
    emoji: g.emoji ?? undefined,
    color: g.color ?? undefined,
    members: g.totalMembers ?? 0,
    totalRounds: g.totalMembers ?? 0,
    status: g.status ?? 'forming',
    amount: g.contributionAmount ?? 0,
    slotsLeft: Math.max(0, (g.totalMembers ?? 0) - (g.memberCount ?? 0)),
    pendingCount: null as number | null,
  }
}

async function buildDashboard(rawMine: any[], uid: string): Promise<Dashboard | null> {
  const active = rawMine.filter((g) => g.status === 'active')
  if (active.length === 0) return null

  const rounds = await Promise.all(active.map((g) => getActiveRound(g.id).catch(() => null)))

  // Next payment: nearest upcoming due date across my active circles (or the most recent overdue one)
  let nextDue: Dashboard['nextDue'] = null
  rounds.forEach((r, i) => {
    const due = toDate(r?.dueDate)
    if (!due) return
    const diff = daysUntil(due)
    const better =
      !nextDue ||
      (diff >= 0 && (nextDue.diff < 0 || diff < nextDue.diff)) ||
      (diff < 0 && nextDue.diff < 0 && diff > nextDue.diff)
    if (better) nextDue = { diff, date: due, amount: active[i].contributionAmount ?? 0 }
  })

  const featured = active[0]
  const round = rounds[0]
  const memberDocs = (await getGroupMembers(featured.id)) as any[]
  const approved = memberDocs.filter((m) => m.status === 'approved' && m.turnNumber != null)
  const profiles = await Promise.all(
    approved.map((m) => getUserProfile(m.userId).catch(() => null))
  )
  const nameOf = (i: number) => (approved[i].userName || (profiles[i] as any)?.name || '') as string

  const orbit: OrbitMember[] = approved.map((m, i) => ({
    id: m.id,
    initial: initialOf(nameOf(i), m.userId === uid),
    turnNumber: m.turnNumber,
    isMe: m.userId === uid,
  }))

  const total = approved.length || featured.totalMembers || 0
  const currentRound = round?.roundNumber ?? 1
  const recipientIdx = approved.findIndex((m) => m.turnNumber === currentRound)
  const me = approved.find((m) => m.userId === uid)

  return {
    groupTitle: featured.title ?? '',
    orbit,
    currentRound,
    total,
    isMyTurn: round?.recipientId === uid,
    recipientName: round?.recipientName || (recipientIdx >= 0 ? nameOf(recipientIdx) : ''),
    pot: round?.amount ?? calcPotAmount(featured.contributionAmount ?? 0, total),
    myTurn: me?.turnNumber ?? null,
    nextDue,
  }
}

export default function HomeScreen() {
  const { colors, tones } = useTheme();
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    bellBtn: {
      position: 'relative',
      padding: 4,
    },
    bellIcon: {
      fontSize: 21,
    },
    bellDot: {
      position: 'absolute',
      top: 4,
      right: 4,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
      borderWidth: 1.5,
      borderColor: colors.background,
    },
    scroll: {
      padding: 16,
      gap: 20,
      paddingBottom: 32,
    },
    section: {
      gap: 10,
    },
    sectionTitle: {
      fontSize: 21,
      fontWeight: '700',
      color: colors.text,
      letterSpacing: -0.3,
      marginTop: 4,
    },
    recvBar: {
      backgroundColor: colors.primary,
      borderRadius: 14,
      paddingHorizontal: 18,
      paddingVertical: 14,
    },
    recvLabel: { fontSize: 17, fontWeight: '500', color: colors.onPrimary, opacity: 0.85 },
    recvTitle: { marginTop: 2, fontSize: 18, fontWeight: '600', color: colors.onPrimary },
    recvAmount: { marginTop: 4, fontSize: 36, fontWeight: '700', color: colors.onPrimary, letterSpacing: -0.5 },
    orbitCard: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      paddingTop: 12,
      overflow: 'hidden',
    },
    orbitLabel: { position: 'absolute', left: 16, top: 14, zIndex: 1, fontSize: 17, fontWeight: '600', color: colors.text },
    legendRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    legendItem: {
      borderRadius: 999,
      paddingHorizontal: 11,
      paddingVertical: 5,
    },
    legendText: { fontSize: 14, fontWeight: '500' },
    tileRow: { flexDirection: 'row', gap: 12 },
    tile: { flex: 1, borderRadius: 14, padding: 16, minHeight: 118 },
    tilePrimary: { backgroundColor: colors.primary },
    tileLabel: { fontSize: 17, fontWeight: '500', color: colors.textSecondary },
    tileBig: { marginTop: 4, fontSize: 40, fontWeight: '600', color: colors.text, letterSpacing: -1 },
    tileSub: { marginTop: 6, fontSize: 17, fontWeight: '600', color: colors.textSecondary },
    sectionLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.textSecondary,
      letterSpacing: 0.5,
      marginBottom: 4,
    },
    groupCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 14,
      gap: 12,
    },
    groupIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.grayBg,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    groupIconText: {
      fontSize: 21,
    },
    groupInfo: {
      flex: 1,
      gap: 3,
    },
    groupTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
    },
    groupMeta: {
      fontSize: 17,
      color: colors.textSecondary,
    },
    progressWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 4,
    },
    progressBar: {
      flex: 1,
      height: 3,
      backgroundColor: colors.borderLight,
      borderRadius: 2,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: colors.primary,
      borderRadius: 2,
    },
    progressText: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    badge: {
      paddingHorizontal: 11,
      paddingVertical: 5,
      borderRadius: 20,
      flexShrink: 0,
    },
    badgeSuccess: {
      backgroundColor: colors.successBg,
    },
    badgeWarn: {
      backgroundColor: colors.warningBg,
    },
    badgeInfo: {
      backgroundColor: colors.infoBg,
    },
    badgeDanger: {
      backgroundColor: colors.dangerBg,
    },
    badgeText: {
      fontSize: 16,
      fontWeight: '600',
    },
    badgeNeutral: {
      backgroundColor: colors.grayBg,
    },
    badgeActive: {
      backgroundColor: colors.primaryLighter,
    },
    publicCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 12,
      gap: 10,
    },
    joinBtn: {
      backgroundColor: colors.infoBg,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
    },
    joinBtnText: {
      fontSize: 15,
      fontWeight: '500',
      color: colors.infoText,
    },
    createBtn: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 6,
    },
    createBtnText: {
      fontSize: 17,
      fontWeight: '600',
      color: colors.onPrimary,
    },
    emptyCard: {
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
    },
    emptyText: {
      fontSize: 17,
      color: colors.textSecondary,
    },
    howCard: {
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 16,
      marginTop: 10,
      gap: 12,
    },
    howTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
    },
    howRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    howNum: {
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 1,
    },
    howNumText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onPrimary,
    },
    howStep: {
      flex: 1,
      fontSize: 15,
      lineHeight: 19,
      color: colors.textSecondary,
    },
    howNote: {
      fontSize: 14,
      lineHeight: 17,
      color: colors.textLight,
    },
    sampleHeader: {
      marginTop: 18,
      marginBottom: 8,
    },
    sampleLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    sampleNote: {
      fontSize: 14,
      lineHeight: 17,
      color: colors.textLight,
      marginTop: 2,
    },
    neighborEmpty: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 14,
    },
    neighborEmptyTitle: {
      fontSize: 17,
      fontWeight: '500',
      color: colors.text,
    },
    neighborEmptyBody: {
      fontSize: 15,
      color: colors.textSecondary,
      marginTop: 2,
    },
  })

  const router = useRouter()
  const { startTour } = useTour()
  const { state } = useAuth()
  const { isSubscribed } = useSubscription()
  const user = (state.status === 'authenticated' || state.status === 'guest') ? state.user : null

  const [myGroups, setMyGroups] = useState<any[]>([])
  const [publicGroups, setPublicGroups] = useState<any[]>([])
  const [dash, setDash] = useState<Dashboard | null>(null)
  const [loading, setLoading] = useState(true)

  const loadGroups = useCallback(() => {
    if (!user) { setLoading(false); return }
    setLoading(true)
    Promise.allSettled([
      getUserGroups(user.uid),
      getPublicGroups(),
    ]).then(async ([mineResult, pubResult]) => {
      // 최신순으로 정렬해서 방금 만든 서클이 맨 위에 오게 한다. createdAt 은
      // Firestore Timestamp(.seconds) — 없는 옛 문서는 뒤로 보낸다.
      const mine = (mineResult.status === 'fulfilled' ? mineResult.value as any[] : [])
        .sort((a, b) => (b?.createdAt?.seconds ?? 0) - (a?.createdAt?.seconds ?? 0))
      const pub  = pubResult.status  === 'fulfilled' ? pubResult.value  as any[] : []
      setMyGroups(mine.map(toGroupCardShape))
      const myIds = new Set(mine.map((g: any) => g.id))
      setPublicGroups(pub.filter((g: any) => !myIds.has(g.id)).map(toGroupCardShape))
      try {
        setDash(await buildDashboard(mine, user.uid))
      } catch {
        setDash(null)
      }
    }).finally(() => setLoading(false))
  }, [user?.uid])

  // My Circles 탭으로 돌아올 때마다 다시 읽는다. 예전엔 uid가 바뀔 때만 읽어서,
  // 게스트가 서클을 만들고 돌아와도 목록이 그대로 비어 있었다 — 만든 게 안 보이고
  // 샘플만 계속 떠서 "다 없어"처럼 보였던 버그. 이제 생성·참여 직후 돌아오면
  // 새 서클이 상단에 뜨고 샘플은 자동으로 사라진다(렌더가 visibleGroups.length으로 갈림).
  useFocusEffect(loadGroups)

  // 2026-12-28: 홈을 켜 둔 채로 계주가 참여를 승인하면 목록이 그대로였다.
  // 아래로 당기면 다시 읽는다.
  const [refreshing, setRefreshing] = useState(false)
  const onRefresh = useCallback(() => {
    setRefreshing(true)
    loadGroups()
    setTimeout(() => setRefreshing(false), 800)
  }, [loadGroups])

  // 초대 링크로 왔다가 로그인하느라 끊긴 참여를 이어 준다.
  const joinRedirected = useRef(false)
  useEffect(() => {
    if (state.status !== 'authenticated') return
    takePendingJoin().then((id) => {
      if (!id) return
      joinRedirected.current = true // 결제 화면이 참여 화면을 덮지 않게
      router.push(`/group/join/${id}` as any)
    })
  }, [state.status])

  // 2026-12-28: 홈을 다 불러오면 하루 한 번 결제 화면을 띄운다 (로그인·미구독자만).
  useEffect(() => {
    if (loading) return
    const t0 = setTimeout(() => {
      if (joinRedirected.current) return
      maybeShowPaywall(router, 'home', {
        signedIn: state.status === 'authenticated',
        subscribed: isSubscribed,
      })
    }, 1500)
    return () => clearTimeout(t0)
  }, [loading, state.status, isSubscribed])

  const refFirstCard = useRef<View>(null)
  const refCreateBtn = useRef<View>(null)
  const refBell = useRef<View>(null)
  const refPublicCard = useRef<View>(null)

  useEffect(() => {
    if (loading) return
    const timer = setTimeout(() => {
      // 투어 비활성화 (release 빌드에서 svg 마스크 미렌더 → 터치 가로채 멈춤). 안정화 후 재활성화.
      if (false) startTour([
        {
          ref: refFirstCard,
          title: t('home.tourCirclesTitle'),
          body: t('home.tourCirclesBody'),
          placement: 'bottom',
        },
        ...(FEATURES.publicGroups ? [{
          ref: refPublicCard,
          title: t('home.tourPublicTitle'),
          body: t('home.tourPublicBody'),
          placement: 'top' as const,
        }] : []),
        {
          ref: refCreateBtn,
          title: t('home.tourCreateTitle'),
          body: t('home.tourCreateBody'),
          placement: 'top',
        },
        {
          ref: refBell,
          title: t('home.tourNotifTitle'),
          body: t('home.tourNotifBody'),
          placement: 'bottom',
        },
      ])
    }, 600)
    return () => clearTimeout(timer)
  }, [loading])

  const visibleGroups = myGroups.filter(g => !FEATURES.neighborCategory || g.category !== 'neighbor')

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <BrandHeader right={
        <TouchableOpacity ref={refBell} style={styles.bellBtn} onPress={() => router.push('/notifications')}>
          <MaterialCommunityIcons name="bell-outline" size={22} color={colors.text} />
          {/* 알림 피드가 아직 실제 데이터에 연결되지 않아(언제나 빈 상태) 늘 켜져
              있는 빨간 점은 "새 알림이 있다"는 거짓 신호였다. 실제로 연결되기
              전까지는 점을 빼고, 탭하면 알림 탭으로는 간다. */}
        </TouchableOpacity>
      } />

      {(state.status === 'guest' || state.status === 'unauthenticated') && <GuestBanner />}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            {dash && (
              <>
                <View style={styles.recvBar}>
                  <Text style={styles.recvLabel} numberOfLines={1}>
                    {(dash.isMyTurn
                      ? t('home.recvMine')
                      : t('home.recvOther', { name: dash.recipientName || '—' })) + ' · ' + dash.groupTitle}
                  </Text>
                  <Text style={styles.recvAmount} numberOfLines={1} adjustsFontSizeToFit>{won(dash.pot)}</Text>
                </View>

                <View style={styles.orbitCard}>
                  <Text style={styles.orbitLabel}>{t('home.orbitTitle')}</Text>
                  <RotationOrbit
                    members={dash.orbit}
                    currentRound={dash.currentRound}
                    centerSub={dash.isMyTurn ? t('home.yourTurn') : t('home.roundWord')}
                  />
                </View>

                <View style={styles.tileRow}>
                  <View style={[styles.tile, styles.tilePrimary]}>
                    <Text style={[styles.tileLabel, { color: colors.onPrimary, opacity: 0.85 }]}>{t('home.nextPayment')}</Text>
                    <Text style={[styles.tileBig, { color: colors.onPrimary }]}>
                      {dash.nextDue ? dDayLabel(dash.nextDue.diff) : t('home.noDue')}
                    </Text>
                    <Text style={[styles.tileSub, { color: colors.onPrimary }]} numberOfLines={1}>
                      {dash.nextDue ? `${shortDate(dash.nextDue.date)} · ${won(dash.nextDue.amount)}` : ''}
                    </Text>
                  </View>
                  <View style={[styles.tile, { backgroundColor: colors.grayBg }]}>
                    <Text style={styles.tileLabel}>{t('home.myOrder')}</Text>
                    <Text style={styles.tileBig}>{dash.myTurn != null ? ordinal(dash.myTurn) : '—'}</Text>
                    <Text style={[styles.tileSub, { color: colors.primary }]} numberOfLines={1}>
                      {dash.myTurn == null
                        ? ''
                        : dash.myTurn === dash.currentRound
                        ? t('home.orderNow', { total: dash.total })
                        : dash.myTurn < dash.currentRound
                        ? t('home.orderDone', { total: dash.total })
                        : t('home.orderLater', { total: dash.total, n: dash.myTurn - dash.currentRound })}
                    </Text>
                  </View>
                </View>

                <View style={styles.legendRow}>
                  <View style={[styles.legendItem, { backgroundColor: colors.chipBlueBg }]}>
                    <Text style={[styles.legendText, { color: colors.chipBlueText }]}>{t('home.legendActive')}</Text>
                  </View>
                  <View style={[styles.legendItem, { backgroundColor: colors.chipGreenBg }]}>
                    <Text style={[styles.legendText, { color: colors.chipGreenText }]}>{t('home.legendPaid')}</Text>
                  </View>
                  <View style={[styles.legendItem, { backgroundColor: colors.chipAmberBg }]}>
                    <Text style={[styles.legendText, { color: colors.chipAmberText }]}>{t('home.legendWaiting')}</Text>
                  </View>
                </View>
              </>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('home.circles')}</Text>
              {visibleGroups.length === 0 ? (
                <>
                  <View ref={refFirstCard} style={styles.emptyCard}>
                    <EmptyState
                      scene={<EmptyCirclesScene />}
                      title={t('home.empty')}
                      body={t('home.emptyBody')}
                    />
                  </View>
                  {/* First thing a guest sees, so say what the app actually does
                      before asking them to create anything. */}
                  <View style={styles.howCard}>
                    <Text style={styles.howTitle}>{t('home.howTitle')}</Text>
                    {[t('home.how1'), t('home.how2'), t('home.how3')].map((step, i) => (
                      <View key={i} style={styles.howRow}>
                        <View style={styles.howNum}>
                          <Text style={styles.howNumText}>{i + 1}</Text>
                        </View>
                        <Text style={styles.howStep}>{step}</Text>
                      </View>
                    ))}
                    <Text style={styles.howNote}>{t('home.howNote')}</Text>
                  </View>

                </>
              ) : visibleGroups.map((g, i) => (
                <View key={g.id} ref={i === 0 ? refFirstCard : undefined}>
                  <GroupCard group={g} onPress={() => router.push(`/group/${g.id}`)} styles={styles} colors={colors} />
                </View>
              ))}
              {/* 만들기 버튼은 내 모임 바로 밑, 예시 서클보다 위 — 예시가 8개라 맨 아래 두면 한참 내려가야 했다. */}
              <TouchableOpacity ref={refCreateBtn} style={[styles.createBtn, { marginTop: 12 }]} activeOpacity={0.85} onPress={() => router.push('/group/create')}>
                <MaterialCommunityIcons name="plus" size={20} color={colors.onPrimary} />
                <Text style={styles.createBtnText}>{t('home.createNew')}</Text>
              </TouchableOpacity>
                  {/* Example circles: always shown (2026-12-28) so the receipt-upload
                      and approval walkthrough is reachable right after sign-in,
                      even when the person already has circles of their own. */}
                  <View style={styles.sampleHeader}>
                    <Text style={styles.sampleLabel}>{t('home.sampleTitle')}</Text>
                    <Text style={styles.sampleNote}>{t('home.sampleNote')}</Text>
                  </View>
                  {SAMPLE_CIRCLES.map((sample) => {
                    const ko = isKorean()
                    return (
                      <GroupCard
                        key={sample.id}
                        group={{
                          id: sample.id,
                          title: ko ? sample.title : sample.titleEn,
                          category: sample.category,
                          emoji: sample.emoji,
                          color: sample.color,
                          members: sample.totalMembers,
                          totalRounds: sample.totalMembers,
                          status: sample.status,
                          amount: sample.contributionAmount,
                        }}
                        amountText={ko
                          ? won(sample.contributionAmount)
                          : `$${sample.contributionAmountEn.toLocaleString()}`}
                        onPress={() => router.push(`/sample/${sample.id}`)}
                        styles={styles}
                        colors={colors}
                      />
                    )
                  })}
            </View>

            {FEATURES.neighborCategory && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{t('home.neighborGroups')}</Text>
              {myGroups.filter(g => g.category === 'neighbor').length === 0 ? (
                <TouchableOpacity
                  style={styles.neighborEmpty}
                  activeOpacity={0.8}
                  onPress={() => router.push('/group/create')}
                >
                  <MaterialCommunityIcons name="home-city-outline" size={22} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.neighborEmptyTitle}>{t('home.neighborEmptyTitle')}</Text>
                    <Text style={styles.neighborEmptyBody}>{t('home.neighborEmptyBody')}</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              ) : myGroups.filter(g => g.category === 'neighbor').map((g) => (
                <GroupCard key={g.id} group={g} onPress={() => router.push(`/group/${g.id}`)} styles={styles} colors={colors} />
              ))}
            </View>
            )}

            {FEATURES.publicGroups && publicGroups.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>{t('home.publicCircles')}</Text>
                {publicGroups.map((g, i) => (
                  <TouchableOpacity
                    key={g.id}
                    ref={i === 0 ? refPublicCard : undefined}
                    style={styles.publicCard}
                    activeOpacity={0.85}
                    onPress={() => router.push(`/group/join/${g.id}`)}
                  >
                    <View style={styles.groupIcon}>
                      <MaterialCommunityIcons name={(categoryIcon[g.category] ?? 'circle-outline') as any} size={22} color={colors.primary} />
                    </View>
                    <View style={styles.groupInfo}>
                      <Text style={styles.groupTitle}>{g.title}</Text>
                      <Text style={styles.groupMeta}>
                        {t('group.membersCount', { n: g.members })} · {won(g.amount)}
                        {g.slotsLeft > 0 ? ` · ${t('group.slotAvailable', { count: g.slotsLeft })}` : ''}
                      </Text>
                    </View>
                    <TouchableOpacity style={styles.joinBtn} onPress={() => router.push(`/group/join/${g.id}`)}>
                      <Text style={styles.joinBtnText}>{t('home.join')}</Text>
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}

        <SafeRender><AdBanner /></SafeRender>
      </ScrollView>
    </SafeAreaView>
  )
}

