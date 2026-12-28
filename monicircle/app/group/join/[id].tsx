import { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../../components/AppText';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/context/auth';
import { getGroup, getMemberRecord, requestJoinGroup } from '@/firebase/groups';
import { useTheme } from '@/context/theme';
import { spacing, fontSize, radius, fontWeight } from '@/constants/theme';
import { t } from '@/i18n';
import { isKorean } from '@/i18n';
import { notify } from '@/lib/confirm';
import FloatingMascot from '@/components/FloatingMascot';
import { requireLogin } from '@/lib/requireLogin';
import { setPendingJoin, clearPendingJoin } from '@/lib/pendingJoin';

type PaymentMethod = 'kakao' | 'toss' | 'bank';

const PAYMENT_METHODS: { id: PaymentMethod; label: string; koreanOnly: boolean }[] = [
  { id: 'kakao', label: t('payment.kakao'), koreanOnly: true },
  { id: 'toss',  label: t('payment.toss'), koreanOnly: true },
  { id: 'bank',  label: t('payment.bank'), koreanOnly: false },
];

export default function JoinGroupScreen() {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
    errorText: { fontSize: fontSize.md, color: colors.textSecondary },
    backLink: { fontSize: fontSize.sm, color: colors.primary },
    header: {
      flexDirection: 'row', alignItems: 'center', gap: spacing.md,
      paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
      backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    back: { fontSize: 29, color: colors.primary, lineHeight: 30 },
    headerTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text },
    content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
    groupCard: {
      backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg,
      alignItems: 'center', gap: spacing.sm,
    },
    groupEmoji: { fontSize: 48 },
    groupTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text, textAlign: 'center' },
    groupSub: { fontSize: fontSize.sm, color: colors.textSecondary },
    stats: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, width: '100%' },
    stat: { flex: 1, alignItems: 'center' },
    statValue: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.text },
    statLabel: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
    divider: { width: 1, height: 32, backgroundColor: colors.border },
    alreadyCard: {
      backgroundColor: colors.success + '15', borderRadius: radius.xl, padding: spacing.lg,
      alignItems: 'center', gap: spacing.md, borderWidth: 1, borderColor: colors.success + '40',
    },
    alreadyText: { fontSize: fontSize.md, color: colors.success, fontWeight: fontWeight.semibold },
    alreadySub: { marginTop: 6, fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
    goBtn: { backgroundColor: colors.primary, borderRadius: radius.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
    goBtnText: { fontSize: fontSize.md, color: colors.surface, fontWeight: fontWeight.semibold },
    sectionTitle: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.text },
    methodList: { gap: spacing.sm },
    methodRow: {
      flexDirection: 'row', alignItems: 'center', gap: spacing.md,
      backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md,
      borderWidth: 1, borderColor: colors.border,
    },
    methodRowActive: { borderColor: colors.primary, backgroundColor: colors.primary + '08' },
    radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
    radioActive: { borderColor: colors.primary },
    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
    methodLabel: { fontSize: fontSize.md, color: colors.text },
    methodLabelActive: { color: colors.primary, fontWeight: fontWeight.semibold },
    notice: { backgroundColor: colors.warning + '15', borderRadius: radius.md, padding: spacing.md },
    noticeText: { fontSize: fontSize.xs, color: colors.text, lineHeight: 18 },
    joinBtn: {
      backgroundColor: colors.primary, borderRadius: radius.lg,
      paddingVertical: spacing.md + 2, alignItems: 'center',
    },
    joinBtnText: { fontSize: fontSize.md, color: colors.surface, fontWeight: fontWeight.semibold },
    disabled: { opacity: 0.6 },
  });

  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const { state } = useAuth();
  const router = useRouter();
  const [group, setGroup] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [memberStatus, setMemberStatus] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank');

  // 2026-12-25: 참여도 돈이 걸린 동작이라 게스트(익명)는 못 들어오게 막는다.
  const currentUser = state.status === 'authenticated' || state.status === 'needs-profile' ? state.user : null;
  const showKorean = isKorean() || Platform.OS !== 'web';
  const availableMethods = PAYMENT_METHODS.filter((m) => showKorean || !m.koreanOnly);

  useEffect(() => {
    if (state.status === 'loading') return;
    if (requireLogin(state.status, router)) {
      // 로그인된 채로 이 화면에 왔으면 더 기억해 둘 초대가 없다.
      clearPendingJoin();
    } else if (groupId) {
      // 로그인·프로필 입력이 끝나면 홈에서 이 화면을 다시 열어 준다.
      setPendingJoin(groupId);
    }
  }, [state.status]);

  // 게스트도 어떤 모임에 초대받았는지는 볼 수 있게 서클 정보는 읽는다
  // (groups/{id} 는 익명 로그인도 읽기 가능). 예전엔 로그인 전엔 아예 안 읽어서
  // "더 둘러보기"를 누르면 빈 로딩 화면에 갇혔다.
  const viewerUid = 'user' in state ? state.user.uid : null;

  useEffect(() => {
    async function init() {
      if (!groupId || !viewerUid) return;
      const [g, member] = await Promise.all([
        getGroup(groupId),
        currentUser ? getMemberRecord(groupId, currentUser.uid) : Promise.resolve(null),
      ]);
      setGroup(g);
      if (member) setMemberStatus(member.status ?? 'pending');
      setLoading(false);
    }
    init();
  }, [groupId, viewerUid, currentUser?.uid]);

  async function handleJoin() {
    // 2026-12-25: 위 useEffect 가 게스트를 로그인 화면으로 보내지만, 레이스
    // 대비로 여기서도 한 번 더 막는다.
    if (!requireLogin(state.status, router, { goHomeOnCancel: true })) return;
    if (!currentUser || !groupId) return;
    setJoining(true);
    try {
      await requestJoinGroup(groupId, currentUser.uid, paymentMethod, '');
      setMemberStatus('pending');
      notify(t('group.joinRequested'), t('group.joinRequestedBody'), () =>
        router.replace('/(tabs)'),
      );
    } catch (e: any) {
      notify(t('common.error'), e.message);
    } finally {
      setJoining(false);
    }
  }

  const CATEGORY_EMOJI: Record<string, string> = {
    friends: '👥', family: '👪', church: '⛪', work: '💼', study: '📚', other: '✨',
  };

  if (loading) {
    return <SafeAreaView edges={['top', 'left', 'right']} style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></SafeAreaView>;
  }

  if (!group) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.center}>
        <Text style={styles.errorText}>{t('group.notFound')}</Text>
        <TouchableOpacity hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}><Text style={styles.backLink}>{t('common.goBack')}</Text></TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}>
          <Text style={styles.back}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('group.joinTitle')}</Text>
        <FloatingMascot size={28} accessory="heart" style={{ marginLeft: 'auto' }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Group Info */}
        <View style={styles.groupCard}>
          <Text style={styles.groupEmoji}>{CATEGORY_EMOJI[group.category] ?? '⭕'}</Text>
          <Text style={styles.groupTitle}>{group.title}</Text>
          <Text style={styles.groupSub}>{t(`categories.${group.category}`)} · {group.isPublic ? t('create.public') : t('create.private')}</Text>

          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>₩{group.contributionAmount?.toLocaleString()}</Text>
              <Text style={styles.statLabel}>{t('group.contributionLabel')}{t('group.contribution')}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{t('group.membersCount', { n: group.totalMembers })}</Text>
              <Text style={styles.statLabel}>{t('group.totalMembersLabel')}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{t(`create.${group.cycle}`)}</Text>
              <Text style={styles.statLabel}>{t('group.cycleLabel')}</Text>
            </View>
          </View>
        </View>

        {memberStatus ? (
          <View style={styles.alreadyCard}>
            <Text style={styles.alreadyText}>
              {memberStatus === 'approved' ? t('group.joinApproved') : t('group.joinPending')}
            </Text>
            {memberStatus === 'approved' ? (
              <TouchableOpacity
                style={styles.goBtn}
                onPress={() => router.replace(`/group/${groupId}`)}
              >
                <Text style={styles.goBtnText}>{t('group.goToGroup')}</Text>
              </TouchableOpacity>
            ) : (
              // No shortcut while pending: the circle's rounds and members are
              // not readable until the organizer approves the request.
              <Text style={styles.alreadySub}>{t('group.joinPendingBody')}</Text>
            )}
          </View>
        ) : (
          <>
            <Text style={styles.sectionTitle}>{t('payment.selectMethod')}</Text>
            <View style={styles.methodList}>
              {availableMethods.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={[styles.methodRow, paymentMethod === m.id && styles.methodRowActive]}
                  onPress={() => setPaymentMethod(m.id)}
                >
                  <View style={[styles.radio, paymentMethod === m.id && styles.radioActive]}>
                    {paymentMethod === m.id && <View style={styles.radioDot} />}
                  </View>
                  <Text style={[styles.methodLabel, paymentMethod === m.id && styles.methodLabelActive]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.notice}>
              <Text style={styles.noticeText}>
                {t('group.joinNotice')}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.joinBtn, joining && styles.disabled]}
              onPress={handleJoin}
              disabled={joining}
            >
              {joining
                ? <ActivityIndicator color={colors.surface} />
                : <Text style={styles.joinBtnText}>{t('group.joinAction')}</Text>
              }
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

