import { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../../components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/context/auth';
import {
  getGroup,
  getGroupMembers,
  getUserProfile,
  completeGroup,
  restartGroup,
  getSharedFundBalance,
} from '@/firebase/groups';
import { calcLeftoverSplit } from '@/firebase/calculations';
import { useTheme } from '@/context/theme';
import { FEATURES } from '@/constants/features';
import { spacing, fontSize, radius, fontWeight } from '@/constants/theme';
import { t } from '@/i18n';
import { recordPositiveAction } from '@/lib/reviewPrompt';
import { confirmAction, notify } from '@/lib/confirm';
import FloatingMascot from '@/components/FloatingMascot';

type MemberSummary = {
  id: string;
  userId: string;
  name: string;
  turnNumber: number | null;
  totalPaid: number;
  potReceived: number;
};

export default function CompleteScreen() {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
    errorText: { fontSize: fontSize.md, color: colors.textSecondary },
  
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    backBtn: { padding: spacing.xs, width: 36 },
    headerTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text },
  
    content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  
    hero: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      padding: spacing.xl,
      gap: spacing.sm,
    },
    heroTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text, textAlign: 'center' },
    heroSub: { fontSize: fontSize.sm, color: colors.textSecondary },
    completeBadge: {
      backgroundColor: colors.success + '20',
      borderRadius: radius.full,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      marginTop: spacing.xs,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    completeBadgeText: { fontSize: fontSize.sm, color: colors.success, fontWeight: fontWeight.semibold },
  
    statsRow: { flexDirection: 'row', gap: spacing.sm },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.md,
      alignItems: 'center',
      gap: 4,
    },
    statLabel: { fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
    statValue: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.primary, textAlign: 'center' },
  
    section: { gap: spacing.md },
    sectionTitle: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.text },
  
    leftoverCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      padding: spacing.lg,
      gap: spacing.sm,
    },
    leftoverRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    leftoverLabel: { fontSize: fontSize.sm, color: colors.textSecondary },
    leftoverValue: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text },
    leftoverTotal: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: spacing.sm,
      marginTop: spacing.xs,
    },
    leftoverTotalLabel: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.text },
    leftoverTotalValue: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.primary },
  
    memberList: { gap: spacing.sm },
    memberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.md,
      gap: spacing.md,
    },
    memberAvatarWrap: { position: 'relative' },
    memberAvatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.primary + '20',
      alignItems: 'center',
      justifyContent: 'center',
    },
    memberAvatarText: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.primary },
    turnBadge: {
      position: 'absolute',
      bottom: -2,
      right: -2,
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: colors.surface,
    },
    turnBadgeText: { fontSize: 14, color: colors.surface, fontWeight: fontWeight.bold },
    memberInfo: { flex: 1, gap: 2 },
    memberName: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.text },
    memberMeta: { fontSize: 14, color: colors.textSecondary },
    memberRefund: { fontSize: 14, color: colors.success, fontWeight: fontWeight.medium },
    memberNetWrap: { alignItems: 'flex-end', gap: 2 },
    memberNetLabel: { fontSize: 14, color: colors.textLight },
    memberNet: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  
    notice: {
      backgroundColor: colors.warning + '20',
      borderRadius: radius.lg,
      padding: spacing.md,
      flexDirection: 'row',
      gap: spacing.xs,
      alignItems: 'flex-start',
    },
    noticeText: { fontSize: fontSize.xs, color: colors.text, lineHeight: 18, flex: 1 },
  
    actionBlock: { gap: spacing.sm },
    primaryBtn: {
      backgroundColor: colors.primary,
      borderRadius: radius.lg,
      paddingVertical: spacing.md + 2,
      alignItems: 'center',
    },
    primaryBtnText: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.surface },
    secondaryBtn: {
      borderRadius: radius.lg,
      paddingVertical: spacing.md,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.primary,
    },
    secondaryBtnText: { fontSize: fontSize.md, fontWeight: fontWeight.medium, color: colors.primary },
    btnDisabled: { opacity: 0.6 },
  });

  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const { state } = useAuth();
  const router = useRouter();

  const [group, setGroup] = useState<any>(null);
  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [restarting, setRestarting] = useState(false);

  const currentUser = state.status === 'authenticated' ? state.user : null;
  const isGyeju = group?.gyejuId === currentUser?.uid;

  useEffect(() => {
    if (!groupId) return;
    load();
  }, [groupId]);

  async function load() {
    const g = await getGroup(groupId!);
    setGroup(g);

    const raw = await getGroupMembers(groupId!);
    const approved = raw.filter((m: any) => m.status === 'approved');

    const withProfiles = await Promise.all(
      approved.map(async (m: any) => {
        const profile = await getUserProfile(m.userId);
        const potReceived =
          m.turnNumber != null ? (g as any).contributionAmount * (g as any).totalMembers : 0;
        return {
          id: m.id,
          userId: m.userId,
          name: profile?.name ?? profile?.email ?? 'Unknown',
          turnNumber: m.turnNumber ?? null,
          totalPaid: (g as any).contributionAmount * (g as any).totalMembers,
          potReceived,
        } as MemberSummary;
      })
    );
    setMembers(withProfiles);

    const spent = await getSharedFundBalance(groupId!);
    setTotalSpent(spent);

    setLoading(false);
  }

  async function handleComplete() {
    if (!groupId || !isGyeju) return;
    confirmAction(
      t('group.completeTitle'),
      t('group.completeBody'),
      async () => {
        setCompleting(true);
        try {
          await completeGroup(groupId);
          recordPositiveAction();
          notify(t('common.done'), t('group.completedBody'), () => router.replace('/(tabs)'));
        } catch (e: any) {
          notify(t('common.error'), e.message);
        } finally {
          setCompleting(false);
        }
      },
      { confirmLabel: t('group.completeAction'), destructive: true },
    );
  }

  async function handleRestart() {
    if (!groupId || !currentUser || !isGyeju) return;
    confirmAction(
      t('group.restartTitle'),
      t('group.restartBody'),
      async () => {
        setRestarting(true);
        try {
          const newId = await restartGroup(groupId, currentUser.uid);
          notify(t('common.done'), t('group.restartedBody'), () => router.replace(`/group/${newId}`));
        } catch (e: any) {
          notify(t('common.error'), e.message);
        } finally {
          setRestarting(false);
        }
      },
      { confirmLabel: t('group.restartAction') },
    );
  }

  if (loading) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </SafeAreaView>
    );
  }

  if (!group) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.center}>
        <Text style={styles.errorText}>{t('group.notFound')}</Text>
      </SafeAreaView>
    );
  }

  const totalRounds = group.totalMembers as number;
  const contribution = group.contributionAmount as number;
  const sharedFund = group.sharedFundAmount ?? 0;
  const totalCollected = contribution * totalRounds * totalRounds;

  const leftover =
    sharedFund > 0
      ? calcLeftoverSplit(sharedFund, totalRounds, totalRounds, totalSpent)
      : null;

  const isAlreadyComplete = group.status === 'complete';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={20} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('complete.title')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <FloatingMascot size={48} accessory="gift" delay={0} />
            <MaterialCommunityIcons name="party-popper" size={44} color={colors.primary} />
            <FloatingMascot size={48} accessory="star" flip delay={500} />
          </View>
          <Text style={styles.heroTitle}>{group.title}</Text>
          <Text style={styles.heroSub}>
            {isAlreadyComplete ? t('complete.roundsDone', { n: totalRounds }) : t('complete.roundsPlanned', { n: totalRounds })}
          </Text>
          {isAlreadyComplete && (
            <View style={styles.completeBadge}>
              <MaterialCommunityIcons name="check" size={14} color={colors.success} />
              <Text style={styles.completeBadgeText}>{t('complete.badge')}</Text>
            </View>
          )}
        </View>

        {/* Summary Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t('complete.totalRounds')}</Text>
            <Text style={styles.statValue}>{t('complete.roundsUnit', { n: totalRounds })}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t('complete.perRound')}</Text>
            <Text style={styles.statValue}>₩{contribution.toLocaleString()}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t('complete.receivedEach')}</Text>
            <Text style={styles.statValue}>
              ₩{(contribution * totalRounds).toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Shared Fund Leftover */}
        {FEATURES.sharedFund && leftover && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('complete.leftoverTitle')}</Text>
            <View style={styles.leftoverCard}>
              <View style={styles.leftoverRow}>
                <Text style={styles.leftoverLabel}>{t('complete.totalPooled')}</Text>
                <Text style={styles.leftoverValue}>
                  ₩{(sharedFund * totalRounds * totalRounds).toLocaleString()}
                </Text>
              </View>
              <View style={styles.leftoverRow}>
                <Text style={styles.leftoverLabel}>{t('complete.totalSpent')}</Text>
                <Text style={[styles.leftoverValue, { color: colors.danger }]}>
                  -₩{totalSpent.toLocaleString()}
                </Text>
              </View>
              <View style={[styles.leftoverRow, styles.leftoverTotal]}>
                <Text style={styles.leftoverTotalLabel}>{t('complete.refundEach')}</Text>
                <Text style={styles.leftoverTotalValue}>
                  ₩{Math.floor(leftover.perMember).toLocaleString()}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Member Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('complete.memberSummary')}</Text>
          <View style={styles.memberList}>
            {members
              .sort((a, b) => (a.turnNumber ?? 99) - (b.turnNumber ?? 99))
              .map((member) => (
                <View key={member.id} style={styles.memberRow}>
                  <View style={styles.memberAvatarWrap}>
                    <View style={styles.memberAvatar}>
                      <Text style={styles.memberAvatarText}>
                        {member.name[0]?.toUpperCase()}
                      </Text>
                    </View>
                    {member.turnNumber != null && (
                      <View style={styles.turnBadge}>
                        <Text style={styles.turnBadgeText}>{member.turnNumber}</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>{member.name}</Text>
                    <Text style={styles.memberMeta}>
                      {t('complete.paidReceived', { paid: member.totalPaid.toLocaleString() })}
                      {member.potReceived > 0
                        ? `₩${member.potReceived.toLocaleString()}`
                        : t('complete.notReceived')}
                    </Text>
                    {FEATURES.sharedFund && leftover && (
                      <Text style={styles.memberRefund}>
                        {t('complete.plusRefund', { amount: Math.floor(leftover.perMember).toLocaleString() })}
                      </Text>
                    )}
                  </View>
                  <View style={styles.memberNetWrap}>
                    <Text style={styles.memberNetLabel}>{t('complete.netLabel')}</Text>
                    <Text
                      style={[
                        styles.memberNet,
                        member.potReceived - member.totalPaid >= 0
                          ? { color: colors.success }
                          : { color: colors.danger },
                      ]}
                    >
                      {member.potReceived - member.totalPaid >= 0 ? '+' : ''}
                      ₩{(member.potReceived - member.totalPaid).toLocaleString()}
                    </Text>
                  </View>
                </View>
              ))}
          </View>
        </View>

        {/* Notice */}
        <View style={styles.notice}>
          <MaterialCommunityIcons name="information-outline" size={16} color={colors.text} style={{ marginTop: 1 }} />
          <Text style={styles.noticeText}>
            {t('complete.recordOnly')}
          </Text>
        </View>

        {/* Actions (gyeju only, not yet complete) */}
        {isGyeju && !isAlreadyComplete && (
          <View style={styles.actionBlock}>
            <TouchableOpacity
              style={[styles.primaryBtn, completing && styles.btnDisabled]}
              onPress={handleComplete}
              disabled={completing}
            >
              {completing ? (
                <ActivityIndicator color={colors.surface} size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>{t('complete.confirmAll')}</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.secondaryBtn, restarting && styles.btnDisabled]}
              onPress={handleRestart}
              disabled={restarting}
            >
              {restarting ? (
                <ActivityIndicator color={colors.primary} size="small" />
              ) : (
                <Text style={styles.secondaryBtnText}>{t('complete.restartSame')}</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Restart only (already complete, gyeju) */}
        {isGyeju && isAlreadyComplete && (
          <View style={styles.actionBlock}>
            <TouchableOpacity
              style={[styles.secondaryBtn, restarting && styles.btnDisabled]}
              onPress={handleRestart}
              disabled={restarting}
            >
              {restarting ? (
                <ActivityIndicator color={colors.primary} size="small" />
              ) : (
                <Text style={styles.secondaryBtnText}>{t('complete.startNewSame')}</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

