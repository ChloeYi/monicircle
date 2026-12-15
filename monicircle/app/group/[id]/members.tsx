import { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../../components/AppText';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useAuth } from '@/context/auth';
import {
  getGroupMembers, getUserProfile, subscribeGroup,
  approveMemberJoin, rejectMemberJoin, assignTurnNumbers, startGroup,
} from '@/firebase/groups';
import { useTheme } from '@/context/theme';
import OrderEditor from '@/components/OrderEditor';
import TurnDrawModal from '@/components/TurnDrawModal';
import { spacing, fontSize, radius, fontWeight } from '@/constants/theme';
import { t, isKorean } from '@/i18n'
import { confirmAction, notify } from '@/lib/confirm';

export default function MembersScreen() {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
    header: {
      flexDirection: 'row', alignItems: 'center', gap: spacing.md,
      paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
      backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    headerInfo: { flex: 1 },
    title: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text },
    subtitle: { fontSize: fontSize.xs, color: colors.warning },
    list: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
    row: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, gap: spacing.md,
    },
    avatar: {
      width: 44, height: 44, borderRadius: 22,
      backgroundColor: colors.primary + '20', alignItems: 'center', justifyContent: 'center',
    },
    avatarText: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.primary },
    info: { flex: 1 },
    name: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text },
    meta: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
    right: { alignItems: 'flex-end', gap: spacing.xs },
    badge: { borderRadius: radius.full, paddingHorizontal: spacing.sm, paddingVertical: 3 },
    badgeText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
    actions: { flexDirection: 'row', gap: spacing.xs },
    approveBtn: { backgroundColor: colors.primary, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 4 },
    approveBtnText: { fontSize: 12, color: colors.surface, fontWeight: fontWeight.semibold },
    rejectBtn: { backgroundColor: colors.danger + '15', borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 4, borderWidth: 1, borderColor: colors.danger + '40' },
    rejectBtnText: { fontSize: 12, color: colors.danger, fontWeight: fontWeight.semibold },
    footer: { gap: spacing.sm, marginTop: spacing.lg },
    shuffleBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
      backgroundColor: colors.primaryBg, borderRadius: radius.md,
      paddingVertical: spacing.md, borderWidth: 1, borderColor: colors.primaryLighter,
    },
    shuffleBtnText: { fontSize: fontSize.sm, color: colors.primary, fontWeight: fontWeight.semibold },
    startBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
      backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: spacing.md,
    },
    startBtnText: { fontSize: fontSize.sm, color: colors.onPrimary, fontWeight: fontWeight.semibold },
    inviteBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
      backgroundColor: colors.primaryBg, borderRadius: radius.md,
      paddingVertical: spacing.md, borderWidth: 1, borderColor: colors.primaryLighter,
      marginBottom: spacing.sm,
    },
    inviteBtnText: { fontSize: fontSize.sm, color: colors.primary, fontWeight: fontWeight.semibold },
  });

  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const { state } = useAuth();
  const router = useRouter();
  const [group, setGroup] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  // 뽑기 연출. 순서는 열 때 한 번 섞어 두고, 확정 버튼에서만 저장한다.
  const [drawOrder, setDrawOrder] = useState<string[] | null>(null);
  const [drawSaving, setDrawSaving] = useState(false);

  const currentUser = state.status === 'authenticated' ? state.user : null;
  const isGyeju = group?.gyejuId === currentUser?.uid;

  // Invite links point to the public join route. On web we reuse the current
  // origin (the app is served under /app); native builds fall back to prod.
  // 초대 링크는 /invite?g=<id> 로 보낸다. 그 페이지는 OG 메타태그(미리보기 카드)만
  // 들고 있다가 /app/group/join/<id> 로 넘긴다. 카톡에 붙였을 때 맨 링크 대신
  // 카드가 뜨게 하려는 것이고, 참여 흐름 자체는 그대로다.
  // 영어로 쓰는 사람이 보낸 링크는 영어 카드가 뜨게 /invite-en 으로 보낸다.
  const invitePath = isKorean() ? 'invite' : 'invite-en';
  const inviteUrl =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? `${window.location.origin}/${invitePath}?g=${groupId}`
      : `https://monicircle.web.app/${invitePath}?g=${groupId}`;

  async function handleCopyInvite() {
    try {
      await Clipboard.setStringAsync(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify(t('create.copyFailed'), inviteUrl);
    }
  }

  async function loadMembers() {
    if (!groupId) return;
    const raw = await getGroupMembers(groupId);
    const withNames = await Promise.all(
      raw.map(async (m: any) => {
        const p = await getUserProfile(m.userId);
        return { ...m, name: p?.name ?? 'Unknown', email: p?.email ?? '' };
      })
    );
    setMembers(withNames);
    setLoading(false);
  }

  useEffect(() => {
    if (!groupId) return;
    const unsub = subscribeGroup(groupId, setGroup);
    loadMembers();
    return unsub;
  }, [groupId]);

  async function handleApprove(memberId: string) {
    await approveMemberJoin(groupId!, memberId);
    await loadMembers();
  }

  async function handleReject(memberId: string) {
    confirmAction(
      t('group.rejectJoinTitle'),
      t('group.rejectJoinBody'),
      async () => {
        await rejectMemberJoin(groupId!, memberId);
        await loadMembers();
      },
      { confirmLabel: t('group.rejectAction'), destructive: true },
    );
  }

  function handleShuffleTurns() {
    const approvedMembers = members.filter((m) => m.status === 'approved');
    if (approvedMembers.length === 0) return;
    // Fisher–Yates. sort(() => Math.random() - 0.5) 는 고르게 섞이지 않는다.
    const ids = approvedMembers.map((m) => m.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setDrawOrder(ids);
  }

  async function handleConfirmDraw() {
    if (!drawOrder) return;
    setDrawSaving(true);
    try {
      await assignTurnNumbers(groupId!, drawOrder.map((memberId, i) => ({ memberId, turnNumber: i + 1 })));
      await loadMembers();
      setDrawOrder(null);
    } catch (e: any) {
      notify(t('common.error'), e.message);
    } finally {
      setDrawSaving(false);
    }
  }

  async function handleSaveOrder(assignments: { memberId: string; turnNumber: number }[]) {
    setSavingOrder(true);
    try {
      await assignTurnNumbers(groupId!, assignments);
      await loadMembers();
      setOrderOpen(false);
    } catch (e: any) {
      notify(t('common.error'), e.message);
    } finally {
      setSavingOrder(false);
    }
  }

  async function handleStartGroup() {
    const approvedMembers = members.filter((m) => m.status === 'approved');
    const allHaveTurns = approvedMembers.every((m) => m.turnNumber != null);
    if (!allHaveTurns) {
      notify(t('group.turnsNeededTitle'), t('group.turnsNeededBody'));
      return;
    }
    confirmAction(
      t('group.startTitle'),
      t('group.startBody', { n: approvedMembers.length }),
      async () => {
        try {
          await startGroup(groupId!);
          notify(t('group.startedTitle'), t('group.startedBody'), () => (router.canGoBack() ? router.back() : router.replace('/(tabs)')));
        } catch (e: any) {
          notify(t('common.error'), e.message);
        }
      },
      { confirmLabel: t('group.startAction') },
    );
  }

  const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
    approved: { color: colors.success,       bg: colors.success + '20', label: t('group.memberApproved') },
    pending:  { color: colors.warning,       bg: colors.warning + '20', label: t('group.memberPending') },
    rejected: { color: colors.danger,        bg: colors.danger  + '15', label: t('group.memberRejected') },
  };

  const approved = members.filter((m) => m.status === 'approved');
  const pending  = members.filter((m) => m.status === 'pending');

  if (loading) {
    return <SafeAreaView edges={['top', 'left', 'right']} style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></SafeAreaView>;
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}>
          <MaterialCommunityIcons name="arrow-left" size={20} color={colors.primary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.title}>{t('group.membersTitle', { n: approved.length, total: group?.totalMembers ?? '?' })}</Text>
          {pending.length > 0 && isGyeju && (
            <Text style={styles.subtitle}>{t('group.pendingCount', { n: pending.length })}</Text>
          )}
        </View>
      </View>

      <FlatList
        data={[...pending, ...approved]}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={isGyeju ? (
          <TouchableOpacity style={styles.inviteBtn} onPress={handleCopyInvite} activeOpacity={0.8}>
            <MaterialCommunityIcons
              name={copied ? 'check' : 'link-variant'}
              size={18}
              color={copied ? colors.successText : colors.primary}
            />
            <Text style={[styles.inviteBtnText, copied && { color: colors.successText }]}>
              {copied ? t('create.inviteCopied') : t('create.inviteCopy')}
            </Text>
          </TouchableOpacity>
        ) : null}
        ListFooterComponent={isGyeju && group?.status === 'forming' ? (
          <View style={styles.footer}>
            <TouchableOpacity style={styles.shuffleBtn} onPress={() => setOrderOpen(true)}>
              <MaterialCommunityIcons name="format-list-numbered" size={16} color={colors.primary} />
              <Text style={styles.shuffleBtnText}>{t('group.assignManual')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shuffleBtn} onPress={handleShuffleTurns}>
              <MaterialCommunityIcons name="shuffle-variant" size={16} color={colors.primary} />
              <Text style={styles.shuffleBtnText}>{t('group.assignAuto')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.startBtn} onPress={handleStartGroup}>
              <MaterialCommunityIcons name="play-circle-outline" size={18} color={colors.onPrimary} />
              <Text style={styles.startBtnText}>{t('group.startCircle')}</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        renderItem={({ item }) => {
          const cfg = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.approved;
          return (
            <View style={styles.row}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.name[0]?.toUpperCase()}</Text>
              </View>
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  {item.turnNumber != null
                    ? t('group.turnNo', { n: item.turnNumber })
                    : item.requestedTurn != null
                    ? t('group.turnRequested', { n: item.requestedTurn })
                    : t('group.turnNone')}
                  {item.userId === group?.gyejuId ? t('group.organizerSuffix') : ''}
                </Text>
              </View>
              <View style={styles.right}>
                <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
                  <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
                </View>
                {isGyeju && item.status === 'pending' && (
                  <View style={styles.actions}>
                    <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(item.id)}>
                      <Text style={styles.approveBtnText}>{t('payment.approveAction')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(item.id)}>
                      <Text style={styles.rejectBtnText}>{t('group.rejectAction')}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          );
        }}
      />
      <TurnDrawModal
        visible={drawOrder != null}
        members={approved.map((m) => ({ id: m.id, name: m.name }))}
        order={drawOrder ?? []}
        saving={drawSaving}
        onConfirm={handleConfirmDraw}
        onRedo={handleShuffleTurns}
        onClose={() => setDrawOrder(null)}
      />

      <OrderEditor
        visible={orderOpen}
        members={approved}
        saving={savingOrder}
        onClose={() => setOrderOpen(false)}
        onSave={handleSaveOrder}
      />
    </SafeAreaView>
  );
}

