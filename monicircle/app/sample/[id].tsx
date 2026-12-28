import React, { useState } from 'react'
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Modal } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Text } from '@/components/AppText'
import { useTheme } from '@/context/theme'
import { t, isKorean } from '@/i18n'
import RotationOrbit, { type OrbitMember } from '@/components/RotationOrbit'
import { SAMPLE_CIRCLES, SAMPLE_MEMBER_NAMES } from '@/constants/sampleCircles'
import MemberAvatar from '@/components/MemberAvatar'
import RoundStatusIcon from '@/components/RoundStatusIcon'
import CircleIcon, { isCircleIconName } from '@/components/CircleIcon'
import FloatingMascot from '@/components/FloatingMascot'
import { ILLUSTRATIONS } from '@/components/EmptyState'
import * as ImagePicker from 'expo-image-picker'
import { notify } from '@/lib/confirm'
import { useSubscription } from '@/context/subscription'
import { maybeShowPaywall } from '@/lib/paywallNudge'
import { useAuth } from '@/context/auth'
import { requireLogin } from '@/lib/requireLogin'
import GuestBanner from '@/components/GuestBanner'

/**
 * Read-only view of one example circle.
 *
 * Tapping an example card used to do nothing, which reads as broken. This shows
 * what a running circle actually looks like -- rotation order, rounds, payment
 * status -- without creating anything. Everything here comes from the constants
 * file; nothing is read from or written to Firestore, and a banner says so.
 */
export default function SampleCircleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { colors } = useTheme()
  const { isTrialActive, isSubscribed } = useSubscription()
  const { state } = useAuth()
  const ko = isKorean()
  const circle = SAMPLE_CIRCLES.find((c) => c.id === id) ?? SAMPLE_CIRCLES[0]

  // Demo-only payment state. Nothing is persisted; reopening the screen resets it.
  const [proofSent, setProofSent] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  // 손님(게스트)이 샘플에서도 실제로 영수증 사진을 넣어볼 수 있게 한다. 카메라와
  // 사진첩은 진짜로 열리고 고른 사진이 그대로 보인다. 다만 이 모임은 실제로 존재하지
  // 않으므로 서버에 올리지는 않고 화면에서만 보여준다.
  const [proofUri, setProofUri] = useState<string | null>(null)

  const pickProof = async (source: 'camera' | 'gallery') => {
    setPickerOpen(false)

    // 2026-12-25: 둘러보기는 보는 것까지만 — 사진을 실제로 고르는 "동작"은
    // 로그인한 사람만. 여기서 막아도 화면 자체(예시 서클 구경)는 계속 게스트로 볼 수 있다.
    if (!requireLogin(state.status, router)) return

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

    setProofUri(result.assets[0].uri)
    setProofSent(true)
    // 올린 결과를 잠깐 보여준 뒤 결제 화면을 띄운다.
    setTimeout(() => {
      maybeShowPaywall(router, 'sampleProof', { signedIn: state.status === 'authenticated' || state.status === 'needs-profile', subscribed: isSubscribed })
    }, 1800)
  }

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    topbar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    topTitle: { fontSize: 17, fontWeight: '600', color: colors.text, flex: 1 },
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      margin: 16,
      padding: 12,
      borderRadius: 12,
      backgroundColor: colors.primary + '14',
      borderWidth: 0.5,
      borderColor: colors.primary + '40',
    },
    bannerText: { flex: 1, fontSize: 14, lineHeight: 18, color: colors.textSecondary },
    headRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
    emojiBox: {
      width: 48,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
    },
    emoji: { fontSize: 25 },
    title: { fontSize: 21, fontWeight: '700', color: colors.text },
    sub: { fontSize: 15, color: colors.textSecondary, marginTop: 2 },
    section: { paddingHorizontal: 16, marginTop: 24 },
    sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 10 },
    roundRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 14,
      marginBottom: 8,
    },
    roundNum: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
    },
    roundNumText: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
    roundStatusEmoji: { fontSize: 19, marginLeft: 2 },
    roundInfo: { flex: 1 },
    roundName: { fontSize: 16, fontWeight: '600', color: colors.text },
    roundMeta: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
    chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    chipText: { fontSize: 14, fontWeight: '600' },
    payCard: {
      marginHorizontal: 16,
      marginTop: 10,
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
    proofRow: {
      marginTop: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      borderRadius: 12,
      backgroundColor: colors.background,
    },
    proofThumb: { width: 54, height: 54, borderRadius: 10, backgroundColor: colors.surface },
    proofName: { fontSize: 15, fontWeight: '600', color: colors.text },
    proofNote: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
    reUpload: { fontSize: 14, fontWeight: '700', color: colors.primary },
    convertRow: {
      marginTop: 12,
      paddingTop: 14,
      borderTopWidth: 0.5,
      borderTopColor: colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    convertText: { flex: 1, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
    convertBtn: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: colors.primary + '1A',
    },
    convertBtnText: { fontSize: 15, fontWeight: '700', color: colors.primary },
    modalWrap: { flex: 1, backgroundColor: '#00000066', justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      padding: 20,
      paddingBottom: 34,
      gap: 14,
    },
    sheetTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
    sheetBody: { fontSize: 15, lineHeight: 21, color: colors.textSecondary },
    dropBox: {
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: colors.primary + '66',
      borderRadius: 14,
      paddingVertical: 24,
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.primary + '0D',
    },
    dropText: { fontSize: 15, fontWeight: '600', color: colors.primary },
    sheetBtnRow: { flexDirection: 'row', gap: 10 },
    sheetBtn: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.primary,
    },
    sheetBtnText: { fontSize: 16, fontWeight: '700', color: colors.onPrimary },
    sheetCancel: { alignItems: 'center', paddingVertical: 10 },
    sheetCancelText: { fontSize: 16, fontWeight: '600', color: colors.textSecondary },
    demoNote: { fontSize: 13, color: colors.textLight, textAlign: 'center' },
    cta: {
      margin: 16,
      marginTop: 28,
      padding: 16,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
    },
    ctaText: { fontSize: 17, fontWeight: '600', color: colors.onPrimary },
  })

  const names = ko ? SAMPLE_MEMBER_NAMES.ko : SAMPLE_MEMBER_NAMES.en
  const total = circle.totalMembers
  const currentRound = Math.min(circle.round, total)
  const members: OrbitMember[] = Array.from({ length: total }, (_, i) => ({
    id: `${circle.id}-m${i}`,
    initial: names[i % names.length].slice(0, ko ? 1 : 2),
    turnNumber: i + 1,
    isMe: i === 0,
  }))

  const amount = ko
    ? `₩${circle.contributionAmount.toLocaleString()}`
    : `$${circle.contributionAmountEn.toLocaleString()}`
  const pot = ko
    ? `₩${(circle.contributionAmount * total).toLocaleString()}`
    : `$${(circle.contributionAmountEn * total).toLocaleString()}`

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.topbar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
        >
          <MaterialCommunityIcons name="chevron-left" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>{t('home.sampleTitle')}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.banner}>
          <MaterialCommunityIcons name="information-outline" size={18} color={colors.primary} />
          <Text style={styles.bannerText}>{t('home.sampleDetailNote')}</Text>
        </View>

        {(state.status === 'guest' || state.status === 'unauthenticated') && <GuestBanner />}

        <View style={styles.headRow}>
          <View style={styles.emojiBox}>
            {isCircleIconName(circle.emoji) ? (
              <CircleIcon name={circle.emoji} size={26} />
            ) : (
              <Text style={styles.emoji}>{circle.emoji}</Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{ko ? circle.title : circle.titleEn}</Text>
            <Text style={styles.sub}>
              {total} {t('group.members')} · {amount} · {t('home.sampleMonthly')}
            </Text>
          </View>
        </View>

        <View style={{ marginTop: 16 }}>
          <RotationOrbit
            members={members}
            currentRound={currentRound}
            centerSub={`${currentRound}/${total}`}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{ko ? '\ub0b4 \ub0a9\ubd80' : 'My payment'}</Text>
        </View>
        <View style={styles.payCard}>
          <View style={styles.payTop}>
            <FloatingMascot size={48} accessory="coin" />
            <View style={{ flex: 1 }}>
              <Text style={styles.payRound}>
                {ko ? `${currentRound}\ud68c\ucc28 \ub0a9\uc785\uae08` : `Round ${currentRound} contribution`}
              </Text>
              <Text style={styles.payAmount}>{amount}</Text>
            </View>
            <View
              style={[
                styles.payBadge,
                { backgroundColor: proofSent ? colors.chipAmberBg : colors.background },
              ]}
            >
              <Text
                style={[
                  styles.payBadgeText,
                  { color: proofSent ? colors.chipAmberText : colors.textLight },
                ]}
              >
                {proofSent
                  ? ko
                    ? '\ud655\uc778 \uc911'
                    : 'Checking'
                  : ko
                    ? '\ubbf8\ub0a9'
                    : 'Unpaid'}
              </Text>
            </View>
          </View>

          {proofSent ? (
            <View style={styles.proofRow}>
              <Image
                source={proofUri ? { uri: proofUri } : ILLUSTRATIONS.proof}
                style={styles.proofThumb}
                resizeMode="cover"
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.proofName}>
                  {ko ? '\uc601\uc218\uc99d\uc744 \uc62c\ub838\uc5b4\uc694' : 'Proof uploaded'}
                </Text>
                <Text style={styles.proofNote}>
                  {ko
                    ? '샘플 모임이라 실제로 전송되진 않아요'
                    : 'This is a sample circle, so nothing was actually sent'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setPickerOpen(true)}>
                <Text style={styles.reUpload}>{ko ? '\ub2e4\uc2dc' : 'Redo'}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.payBtn} onPress={() => setPickerOpen(true)}>
              <MaterialCommunityIcons name="camera-outline" size={20} color={colors.onPrimary} />
              <Text style={styles.payBtnText}>
                {ko ? '\uc601\uc218\uc99d \uc62c\ub9ac\uae30' : 'Upload proof'}
              </Text>
            </TouchableOpacity>
          )}

          {proofSent && (
            <View style={styles.convertRow}>
              <Text style={styles.convertText}>
                {ko
                  ? '실제 모임에서도 이렇게 올리고, 계주가 확인해요'
                  : 'Real circles work exactly like this'}
              </Text>
              <TouchableOpacity style={styles.convertBtn} onPress={() => router.push('/group/create')}>
                <Text style={styles.convertBtnText}>
                  {ko ? '모임 만들기' : 'Create one'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {proofSent && isTrialActive && (
            <Text style={styles.demoNote}>
              {ko
                ? '지금은 5일 무료 체험 중이라 모든 기능을 쓸 수 있어요'
                : 'Your 5-day free trial is running, so every feature is open'}
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('home.sampleRounds')}</Text>
          {members.map((m, i) => {
            const roundNo = i + 1
            const done = roundNo < currentRound
            const now = roundNo === currentRound
            const bg = done ? colors.chipGreenBg : now ? colors.chipAmberBg : colors.background
            const fg = done ? colors.chipGreenText : now ? colors.chipAmberText : colors.textLight
            const status = done ? 'done' : now ? 'current' : 'upcoming'
            return (
              <View key={m.id} style={styles.roundRow}>
                <View style={styles.roundNum}>
                  <Text style={styles.roundNumText}>{roundNo}</Text>
                </View>
                <MemberAvatar seed={i} size={32} />
                <View style={styles.roundInfo}>
                  <Text style={styles.roundName}>{names[i % names.length]}</Text>
                  <Text style={styles.roundMeta}>{pot}</Text>
                </View>
                <RoundStatusIcon status={status} size={22} />
              </View>
            )
          })}
        </View>

        <TouchableOpacity style={styles.cta} onPress={() => router.push('/group/create')}>
          <Text style={styles.ctaText}>{t('home.sampleCta')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.modalWrap}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>
              {ko ? '\ub0a9\ubd80 \uc778\uc99d' : 'Payment proof'}
            </Text>
            <Text style={styles.sheetBody}>
              {ko
                ? '\uc2e4\uc81c \ubaa8\uc784\uc5d0\uc120 \uc5ec\uae30\uc11c \uce74\uba54\ub77c\ub098 \uc0ac\uc9c4\ucca9\uc774 \uc5f4\ub9ac\uace0, \uc62c\ub9b0 \uc601\uc218\uc99d\uc744 \uacc4\uc8fc\uac00 \ud655\uc778\ud574\uc694.'
                : 'In a real circle this opens your camera or photo library, and the organizer checks the receipt you upload.'}
            </Text>

            <View style={styles.dropBox}>
              <MaterialCommunityIcons name="image-plus" size={34} color={colors.primary} />
              <Text style={styles.dropText}>
                {ko ? '\uc601\uc218\uc99d \uc0ac\uc9c4' : 'Receipt photo'}
              </Text>
            </View>

            <View style={styles.sheetBtnRow}>
              <TouchableOpacity
                style={styles.sheetBtn}
                onPress={() => pickProof('gallery')}
              >
                <MaterialCommunityIcons name="image-outline" size={19} color={colors.onPrimary} />
                <Text style={styles.sheetBtnText}>{t('payment.library')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sheetBtn}
                onPress={() => pickProof('camera')}
              >
                <MaterialCommunityIcons name="camera-outline" size={19} color={colors.onPrimary} />
                <Text style={styles.sheetBtnText}>{t('payment.camera')}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.demoNote}>
              {ko
                ? '샘플 모임이라 고른 사진은 이 화면에만 보이고 전송되지 않아요'
                : 'This is a sample circle — your photo stays on this screen and is not sent'}
            </Text>

            <TouchableOpacity style={styles.sheetCancel} onPress={() => setPickerOpen(false)}>
              <Text style={styles.sheetCancelText}>{ko ? '\ub2eb\uae30' : 'Close'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}
