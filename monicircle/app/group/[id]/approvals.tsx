import React, { useState, useEffect } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  Modal,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../../components/AppText'
import { t } from '@/i18n'
import { confirmAction, notify } from '@/lib/confirm'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '../../../context/theme';
import { recordPositiveAction } from '@/lib/reviewPrompt'
import { subscribeProofs, approveProof, rejectProof, type PaymentProof } from '@/firebase/proofs'
import { getActiveRound } from '@/firebase/groups'
import EmptyState, { ILLUSTRATIONS } from '@/components/EmptyState'

// Was a hardcoded sample row naming a member who does not exist. The real
// overdue list needs the round's due date and the set of members without an
// approved proof; until that is wired up, show nothing rather than a fiction.
const MOCK_OVERDUE: { id: string; initials: string; name: string; round: number; dueDate: string }[] = []

export default function ApprovalsScreen() {
  const { colors, tones } = useTheme();
  const avatarColors = [tones.orange.bg, tones.coral.bg, tones.violet.bg]
  const avatarTextColors = [tones.orange.text, tones.coral.text, tones.violet.text]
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
    topbarTitle: { fontSize: 15, fontWeight: '500', color: colors.text },
    topbarSub: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
    scroll: { padding: 16, gap: 10, paddingBottom: 32 },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.textSecondary,
      letterSpacing: 0.5,
      marginBottom: 4,
    },
    proofCard: {
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 14,
      gap: 12,
    },
    proofCardDone: { opacity: 0.6 },
    overdueCard: { borderColor: colors.dangerBg },
    proofHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    avatarText: { fontSize: 12, fontWeight: '500' },
    proofHeaderInfo: { flex: 1 },
    proofName: { fontSize: 14, fontWeight: '500', color: colors.text },
    proofMeta: { fontSize: 12, color: colors.textSecondary },
    badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
    badgeSuccess: { backgroundColor: colors.successBg },
    badgeWarn: { backgroundColor: colors.warningBg },
    badgeDanger: { backgroundColor: colors.dangerBg },
    badgeText: { fontSize: 12, fontWeight: '500' },
    screenshotBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.background,
      borderRadius: 8,
      padding: 10,
    },
    screenshotIcon: {
      width: 40,
      height: 40,
      backgroundColor: colors.infoBg,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    screenshotInfo: { flex: 1 },
    screenshotTitle: { fontSize: 13, fontWeight: '500', color: colors.text },
    screenshotMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
    viewBtn: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
      borderWidth: 0.5,
      borderColor: colors.border,
    },
    viewBtnText: { fontSize: 12, color: colors.textSecondary },
    actionRow: { flexDirection: 'row', gap: 10 },
    approveBtn: {
      flex: 1,
      backgroundColor: colors.successBg,
      borderRadius: 8,
      padding: 10,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 4,
    },
    approveBtnText: { fontSize: 14, fontWeight: '500', color: colors.successText },
    rejectBtn: {
      flex: 1,
      backgroundColor: colors.dangerBg,
      borderRadius: 8,
      padding: 10,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 4,
    },
    rejectBtnText: { fontSize: 14, fontWeight: '500', color: colors.dangerText },
    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 24,
      alignItems: 'center',
      gap: 8,
      borderWidth: 0.5,
      borderColor: colors.border,
    },
    emptyText: { fontSize: 14, color: colors.textSecondary },
    imageModal: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.95)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    imageModalClose: {
      position: 'absolute',
      top: 56,
      right: 20,
      zIndex: 10,
      padding: 8,
    },
    imageModalImg: {
      width: '100%',
      height: '80%',
    },
  })

  const router = useRouter()
  const { id: groupId } = useLocalSearchParams<{ id: string }>()
  // The round number was hardcoded to 4 here.
  const [activeRound, setActiveRound] = useState<any>(null)
  useEffect(() => {
    if (!groupId) return
    getActiveRound(groupId).then(setActiveRound).catch(() => setActiveRound(null))
  }, [groupId])
  const [proofs, setProofs] = useState<PaymentProof[]>([])
  const [viewImage, setViewImage] = useState<string | null>(null)

  useEffect(() => {
    if (!groupId) return
    // subscribeProofs 는 전체를 넘긴다. 이 화면은 대기 중인 건만 다룬다.
    const unsub = subscribeProofs(groupId, (all) =>
      setProofs(all.filter((p) => p.status === 'pending')),
    )
    return unsub
  }, [groupId])

  const handleApprove = (proof: PaymentProof) => {
    confirmAction(
      t('payment.approveTitle'),
      t('payment.approveConfirm', { name: proof.userName }),
      async () => {
        try {
          await approveProof(groupId!, proof.id, proof.storagePath)
          recordPositiveAction()
        } catch (e: any) {
          notify(t('common.error'), e.message)
        }
      },
      { confirmLabel: t('payment.approveAction') },
    )
  }

  const handleReject = (proof: PaymentProof) => {
    confirmAction(
      t('payment.rejectTitle'),
      t('payment.rejectConfirm', { name: proof.userName }),
      async () => {
        try {
          await rejectProof(groupId!, proof.id, proof.storagePath)
        } catch (e: any) {
          notify(t('common.error'), e.message)
        }
      },
      { confirmLabel: t('payment.rejectAction'), destructive: true },
    )
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.topbar}>
        <TouchableOpacity hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}><MaterialCommunityIcons name="arrow-left" size={20} color={colors.textSecondary} /></TouchableOpacity>
        <View style={styles.topbarCenter}>
          <Text style={styles.topbarTitle}>{t('payment.approveTitle')}</Text>
          <Text style={styles.topbarSub}>
            {activeRound
              ? t('payment.awaitingSub', { n: proofs.length, round: activeRound.roundNumber })
              : t('payment.awaitingSubNoRound', { n: proofs.length })}
          </Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* Full-screen image viewer */}
      <Modal visible={!!viewImage} transparent animationType="fade" onRequestClose={() => setViewImage(null)}>
        <View style={styles.imageModal}>
          <TouchableOpacity style={styles.imageModalClose} onPress={() => setViewImage(null)}>
            <MaterialCommunityIcons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          {viewImage && <Image source={{ uri: viewImage }} style={styles.imageModalImg} resizeMode="contain" />}
        </View>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        <Text style={styles.sectionLabel}>{t('payment.proofSection', { n: proofs.length })}</Text>

        {proofs.length === 0 && (
          <View style={styles.emptyCard}>
            <EmptyState
              illustration={ILLUSTRATIONS.allApproved}
              title={t('payment.allReviewed')}
              body={t('payment.allReviewedBody')}
              compact
            />
          </View>
        )}

        {proofs.map((p, i) => (
          <View key={p.id} style={styles.proofCard}>
            <View style={styles.proofHeader}>
              <View style={[styles.avatar, { backgroundColor: avatarColors[i % avatarColors.length] }]}>
                <Text style={[styles.avatarText, { color: avatarTextColors[i % avatarTextColors.length] }]}>
                  {p.userInitials}
                </Text>
              </View>
              <View style={styles.proofHeaderInfo}>
                <Text style={styles.proofName}>{p.userName}</Text>
                <Text style={styles.proofMeta}>Submitted {p.submittedAt?.toDate?.()?.toLocaleDateString() ?? '—'}</Text>
              </View>
              <View style={[styles.badge, styles.badgeWarn]}>
                <Text style={[styles.badgeText, { color: colors.warningText }]}>{t('payment.pendingLabel')}</Text>
              </View>
            </View>

            <View style={styles.screenshotBox}>
              <View style={styles.screenshotIcon}>
                <MaterialCommunityIcons name="image-outline" size={20} color={colors.primary} />
              </View>
              <View style={styles.screenshotInfo}>
                <Text style={styles.screenshotTitle}>{p.method} screenshot</Text>
                <Text style={styles.screenshotMeta}>
                  ₩{p.amount.toLocaleString()} → {p.recipient} · Round {p.round}
                </Text>
              </View>
              <TouchableOpacity style={styles.viewBtn} onPress={() => setViewImage(p.imageUrl)}>
                <Text style={styles.viewBtnText}>{t('payment.view')}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(p)} activeOpacity={0.85}>
                <MaterialCommunityIcons name="check" size={16} color={colors.successText} />
                <Text style={styles.approveBtnText}>{t('payment.approve')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(p)} activeOpacity={0.85}>
                <MaterialCommunityIcons name="close" size={16} color={colors.dangerText} />
                <Text style={styles.rejectBtnText}>{t('payment.reject')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {MOCK_OVERDUE.length > 0 && (
          <Text style={[styles.sectionLabel, { marginTop: 8 }]}>{t('payment.overdueLabel')}</Text>
        )}

        {MOCK_OVERDUE.map((o) => (
          <View key={o.id} style={[styles.proofCard, styles.overdueCard]}>
            <View style={styles.proofHeader}>
              <View style={[styles.avatar, { backgroundColor: colors.dangerBg }]}>
                <Text style={[styles.avatarText, { color: colors.dangerText }]}>{o.initials}</Text>
              </View>
              <View style={styles.proofHeaderInfo}>
                <Text style={styles.proofName}>{o.name}</Text>
                <Text style={styles.proofMeta}>{t('payment.dueNoProof', { date: o.dueDate })}</Text>
              </View>
              <View style={[styles.badge, styles.badgeDanger]}>
                <Text style={[styles.badgeText, { color: colors.dangerText }]}>{t('group.overdue')}</Text>
              </View>
            </View>
          </View>
        ))}

      </ScrollView>
    </SafeAreaView>
  )
}

