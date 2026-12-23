import React, { useState, useEffect } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
  Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText'
import { t } from '@/i18n'
import { useRouter, useLocalSearchParams } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '../../context/theme';
import { FEATURES } from '../../constants/features'
import { useAuth } from '@/context/auth'
import { recordPositiveAction } from '@/lib/reviewPrompt'
import { getGroup, getActiveRound } from '@/firebase/groups'
import { uploadProof, getMyProofForRound, type PaymentProof } from '@/firebase/proofs'
import { notify } from '@/lib/confirm'
import FloatingMascot from '@/components/FloatingMascot'


export default function MemberViewScreen() {
  const { colors } = useTheme();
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
    scroll: { padding: 16, gap: 12, paddingBottom: 32 },
    myStatusCard: {
      backgroundColor: colors.primary,
      borderRadius: 14,
      padding: 16,
      alignItems: 'center',
    },
    myStatusLabel: { fontSize: 14, color: colors.primaryLighter, marginBottom: 4 },
    myStatusAmount: { fontSize: 29, fontWeight: '500', color: colors.onPrimary },
    myStatusDate: { fontSize: 15, color: colors.primaryLighter, marginTop: 4 },
    progressBar: {
      width: '100%',
      height: 4,
      backgroundColor: 'rgba(255,255,255,0.2)',
      borderRadius: 2,
      marginTop: 12,
      overflow: 'hidden',
    },
    progressFill: { height: '100%', backgroundColor: colors.onPrimary, borderRadius: 2 },
    myStatusSub: { fontSize: 14, color: colors.primaryLighter, marginTop: 6 },
    statsRow: { flexDirection: 'row', gap: 10 },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 10,
      padding: 12,
      borderWidth: 0.5,
      borderColor: colors.border,
      gap: 4,
    },
    statLabel: { fontSize: 14, color: colors.textSecondary },
    statValue: { fontSize: 17, fontWeight: '500', color: colors.text },
    sectionLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.textSecondary,
      letterSpacing: 0.5,
      marginBottom: 2,
    },
    sendToCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.primaryBg,
      borderWidth: 1,
      borderColor: colors.primaryLighter,
      borderRadius: 12,
      padding: 12,
    },
    avatar: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    avatarText: { fontSize: 14, fontWeight: '500' },
    sendToInfo: { flex: 1, gap: 2 },
    sendToName: { fontSize: 17, fontWeight: '500', color: colors.successText },
    sendToMeta: { fontSize: 14, color: colors.primary },
    sendToMethod: { fontSize: 15, fontWeight: '500', color: colors.successText },
    badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
    badgeSuccess: { backgroundColor: colors.successBg },
    badgeWarn: { backgroundColor: colors.warningBg },
    badgeDanger: { backgroundColor: colors.dangerBg },
    badgeText: { fontSize: 14, fontWeight: '500' },
    paymentCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 14,
    },
    paymentInfo: { flex: 1 },
    paymentName: { fontSize: 16, fontWeight: '500', color: colors.text },
    paymentMeta: { fontSize: 14, color: colors.textSecondary },
    uploadBox: {
      borderWidth: 1,
      borderColor: colors.border,
      borderStyle: 'dashed',
      borderRadius: 12,
      padding: 20,
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.surface,
    },
    uploadTitle: { fontSize: 17, fontWeight: '500', color: colors.text },
    uploadSub: { fontSize: 15, color: colors.textSecondary },
    compCard: {
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 14,
      gap: 10,
    },
    compRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    compLabel: { fontSize: 16, color: colors.textSecondary },
    compValue: { fontSize: 16, fontWeight: '500', color: colors.text },
    compDivider: { height: 0.5, backgroundColor: colors.border },
    tabBar: {
      flexDirection: 'row',
      borderTopWidth: 0.5,
      borderTopColor: colors.border,
      backgroundColor: colors.surface,
    },
    tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 8, gap: 2 },
    tabLabel: { fontSize: 14, color: colors.textLight },
    tabLabelActive: { color: colors.primary },
    modalWrap: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(0,0,0,0.5)',
    },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: 20,
      paddingBottom: 32,
      gap: 12,
    },
    sheetTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
    sheetBody: { fontSize: 15, color: colors.textSecondary, lineHeight: 20 },
    dropBox: {
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: colors.primaryLighter,
      borderRadius: 14,
      paddingVertical: 28,
      alignItems: 'center',
      gap: 8,
      marginTop: 4,
    },
    dropText: { fontSize: 16, fontWeight: '600', color: colors.primary },
    sheetBtnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
    sheetBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 14,
    },
    sheetBtnText: { fontSize: 16, fontWeight: '700', color: colors.onPrimary },
    sheetCancel: { alignItems: 'center', paddingVertical: 10 },
    sheetCancelText: { fontSize: 16, color: colors.textSecondary },
  })

  const router = useRouter()
  const { groupId } = useLocalSearchParams<{ groupId: string }>()
  const { state } = useAuth()
  const user = state.status === 'authenticated' ? state.user : null

  const [proof, setProof] = useState<PaymentProof | null>(null)
  const [uploading, setUploading] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  // The round, amount and recipient a proof is filed against must come from
  // the circle itself. They used to be hardcoded, so every proof was recorded
  // against round 4 with a recipient who does not exist.
  const [group, setGroup] = useState<any>(null)
  const [round, setRound] = useState<any>(null)

  useEffect(() => {
    if (!groupId) return
    getGroup(groupId).then(setGroup).catch(() => setGroup(null))
    getActiveRound(groupId).then(setRound).catch(() => setRound(null))
  }, [groupId])

  useEffect(() => {
    if (!user || !groupId || !round) return
    getMyProofForRound(groupId, round.roundNumber, user.uid).then(setProof).catch(() => {})
  }, [user, groupId, round])

  const handleUpload = async (source: 'camera' | 'gallery') => {
    const permission = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync()

    if (!permission.granted) {
      notify(t('payment.permissionNeeded'), t('payment.permissionBody', { source }))
      return
    }

    const result = source === 'camera'
      ? await ImagePicker.launchCameraAsync({ quality: 1 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', quality: 1 })

    if (result.canceled || !result.assets[0]) return
    if (!user || !groupId || !round) return

    setUploading(true)
    try {
      await uploadProof({
        groupId,
        roundNumber: round.roundNumber,
        userId: user.uid,
        userName: user.displayName ?? 'Unknown',
        userInitials: (user.displayName ?? 'U').split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2),
        method: group?.paymentMethod ?? '',
        // round.amount 는 그 회차 수령자가 받는 총액(1인당 금액 x 회차 수)이다.
        // 증빙에 적어야 할 값은 '이 사람이 낸 돈', 즉 1인당 납입금이다.
        amount: group?.contributionAmount ?? 0,
        recipient: round.recipientName ?? '',
        imageUri: result.assets[0].uri,
        preApproved: group?.gyejuId === user.uid,
      })
      const saved = await getMyProofForRound(groupId, round.roundNumber, user.uid)
      setProof(saved)
      recordPositiveAction()
    } catch (e: any) {
      notify(t('payment.uploadFailed'), e.message)
    } finally {
      setUploading(false)
    }
  }

  const promptUpload = () => {
    // React Native Web has no working multi-button Alert (taps do nothing) and no
    // camera capture — go straight to the file picker on web.
    if (Platform.OS === 'web') {
      handleUpload('gallery')
      return
    }
    // 예전엔 OS 기본 Alert 팝업(영어 "Camera"/"Gallery" 고정 텍스트)이 떴는데,
    // 지금은 샘플 화면("Example circles")에서 쓰던 예쁜 바텀시트와 똑같은
    // 모양으로 보여주고, 실제 업로드(handleUpload)로 연결한다.
    setPickerOpen(true)
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.topbar}>
        <TouchableOpacity hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}><MaterialCommunityIcons name="arrow-left" size={20} color={colors.textSecondary} /></TouchableOpacity>
        <View style={styles.topbarCenter}>
          <Text style={styles.topbarTitle} numberOfLines={1}>{group?.title ?? '—'}</Text>
          <Text style={styles.topbarSub}>
            {round ? t('payment.memberView', { n: round.roundNumber }) : t('payment.noActiveRound')}
          </Text>
        </View>
        <FloatingMascot size={28} accessory="coin" />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* The payout summary, the "send payment to" card and the savings
            comparison that used to sit here were hardcoded sample values --
            including a recipient name and a Kakao Pay phone number a user
            could actually have transferred money to. They are removed until
            this screen reads the member's real round data. */}

        <Text style={styles.sectionLabel}>{t('payment.yourPaymentThisRound')}</Text>
        {uploading ? (
          <View style={styles.uploadBox}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.uploadTitle}>{t('payment.uploading')}</Text>
            <Text style={styles.uploadSub}>{t('payment.uploadingSub')}</Text>
          </View>
        ) : proof ? (
          <View style={styles.paymentCard}>
            <MaterialCommunityIcons name="check-circle-outline" size={20} color={colors.successText} />
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentName}>{t('payment.proofSubmitted')}</Text>
              <Text style={styles.paymentMeta}>
                {proof.status === 'pending' ? t('payment.waitingApproval') :
                 proof.status === 'approved' ? t('payment.approvedMark') : t('payment.rejectedResubmit')}
              </Text>
            </View>
            <View style={[styles.badge,
              proof.status === 'pending' ? styles.badgeWarn :
              proof.status === 'approved' ? styles.badgeSuccess : styles.badgeDanger
            ]}>
              <Text style={[styles.badgeText, {
                color: proof.status === 'pending' ? colors.warningText :
                       proof.status === 'approved' ? colors.successText : colors.dangerText
              }]}>
                {proof.status === 'pending' ? t('payment.badgePending')
                  : proof.status === 'approved' ? t('payment.badgeApproved') : t('payment.badgeRejected')}
              </Text>
            </View>
          </View>
        ) : !round ? (
          <View style={styles.uploadBox}>
            <MaterialCommunityIcons name="clock-outline" size={20} color={colors.textLight} />
            <Text style={styles.uploadTitle}>{t('payment.noActiveRound')}</Text>
            <Text style={styles.uploadSub}>{t('payment.noActiveRoundBody')}</Text>
          </View>
        ) : (
          <TouchableOpacity style={styles.uploadBox} onPress={promptUpload} activeOpacity={0.85}>
            <MaterialCommunityIcons name="upload-outline" size={20} color={colors.primary} />
            <Text style={styles.uploadTitle}>{t('payment.uploadTitle')}</Text>
            <Text style={styles.uploadSub}>{t('payment.uploadSub')}</Text>
          </TouchableOpacity>
        )}

      </ScrollView>

      <View style={styles.tabBar}>
        {[
          // 'status'/'proof' 는 이 화면 자체(내 납입 현황·증빙 업로드)라 눌러도 할 일이
          // 없다. 'spending'/'schedule' 은 이미 있는 공동경비/일정 화면으로 실제 이동한다.
          // (전에는 네 개 다 onPress가 아예 없어서 전부 눌리지 않는 버튼이었다.)
          { id: 'status', label: t('payment.tabMyStatus'), icon: 'view-dashboard-outline', onPress: undefined },
          { id: 'proof', label: t('payment.tabProof'), icon: 'upload-outline', onPress: undefined },
          ...(FEATURES.sharedFund ? [{ id: 'spending', label: t('payment.tabSpending'), icon: 'receipt-outline', onPress: () => router.push(`/group/${groupId}/spending` as any) }] : []),
          { id: 'schedule', label: t('payment.tabSchedule'), icon: 'calendar-outline', onPress: () => router.push(`/group/${groupId}/schedule` as any) },
        ].map((tab) => (
          <TouchableOpacity key={tab.id} style={styles.tabBtn} onPress={tab.onPress} disabled={!tab.onPress}>
            <MaterialCommunityIcons
              name={tab.icon as any}
              size={20}
              color={tab.id === 'status' ? colors.primary : colors.textLight}
            />
            <Text style={[styles.tabLabel, tab.id === 'status' && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.modalWrap}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{t('payment.uploadPrompt')}</Text>
            <Text style={styles.sheetBody}>{t('payment.uploadPromptBody')}</Text>

            <View style={styles.dropBox}>
              <MaterialCommunityIcons name="image-plus" size={34} color={colors.primary} />
              <Text style={styles.dropText}>{t('payment.receiptPhoto')}</Text>
            </View>

            <View style={styles.sheetBtnRow}>
              <TouchableOpacity
                style={styles.sheetBtn}
                onPress={() => {
                  setPickerOpen(false)
                  handleUpload('gallery')
                }}
              >
                <MaterialCommunityIcons name="image-outline" size={19} color={colors.onPrimary} />
                <Text style={styles.sheetBtnText}>{t('payment.library')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sheetBtn}
                onPress={() => {
                  setPickerOpen(false)
                  handleUpload('camera')
                }}
              >
                <MaterialCommunityIcons name="camera-outline" size={19} color={colors.onPrimary} />
                <Text style={styles.sheetBtnText}>{t('payment.camera')}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.sheetCancel} onPress={() => setPickerOpen(false)}>
              <Text style={styles.sheetCancelText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

