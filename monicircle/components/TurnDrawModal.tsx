import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Modal, View, StyleSheet, Animated, Easing, TouchableOpacity, Image, Dimensions } from 'react-native'
import { Text } from './AppText'
import { useTheme } from '@/context/theme';
import { spacing, fontSize, radius, fontWeight } from '@/constants/theme'
import { t } from '@/i18n'
import { ILLUSTRATIONS } from './EmptyState'

/**
 * 순번 뽑기 연출.
 *
 * 결과(순서)는 열기 전에 이미 정해져 있다. 이 모달은 그 결과를 "금화가 원을 돌다
 * 멈추는" 식으로 한 명씩 보여줄 뿐이다. 실제 저장은 마지막 "이 순번으로 정하기"를
 * 눌렀을 때 onConfirm 으로 넘긴다 — 연출 도중 닫아도 아무것도 바뀌지 않는다.
 */
export type DrawMember = { id: string; name: string }

type Props = {
  visible: boolean
  members: DrawMember[]          // 뽑기 대상 (승인된 멤버)
  order: string[]                // 결정된 순서: order[0] 이 1번
  onConfirm: () => void | Promise<void>
  onClose: () => void
  onRedo?: () => void
  saving?: boolean
}

const W = Math.min(Dimensions.get('window').width, 420)
const RING_R = W * 0.32
const AVATAR = 44
const PALETTE = ['#5B9BD5', '#7DC4A5', '#E8A87C', '#C38FCF', '#F2C94C', '#7FB8E0', '#E07A7A', '#9CC27A']

export default function TurnDrawModal({ visible, members, order, onConfirm, onClose, onRedo, saving }: Props) {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(8, 14, 24, 0.72)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
    card: { width: '100%', maxWidth: 440, backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, alignItems: 'center', gap: spacing.sm },
    title: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text, textAlign: 'center' },
    subtitle: { fontSize: fontSize.sm, color: colors.textSecondary, textAlign: 'center' },
    ringWrap: { alignItems: 'center', justifyContent: 'center', marginVertical: spacing.md },
    ring: { position: 'absolute', borderWidth: 2, borderColor: colors.border, borderStyle: 'dashed' },
    pointerArm: { position: 'absolute', width: 28, alignItems: 'center', justifyContent: 'flex-start' },
    coin: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#F6C34A', alignItems: 'center', justifyContent: 'center',
            shadowColor: '#F6C34A', shadowOpacity: 0.8, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
    coinInner: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
    seat: { position: 'absolute', alignItems: 'center', width: 72 },
    avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
    avatarPicked: { borderColor: '#F6C34A' },
    avatarText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.md },
    seatName: { marginTop: 4, fontSize: 11, color: colors.textSecondary, maxWidth: 72 },
    badge: { position: 'absolute', top: -8, right: -8, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, backgroundColor: '#F6C34A', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface },
    badgeText: { fontSize: 12, fontWeight: fontWeight.bold, color: '#3A2A00' },
    center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
    actions: { flexDirection: 'row', gap: spacing.sm, width: '100%', marginTop: spacing.sm },
    secondaryBtn: { flex: 1, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.background },
    secondaryText: { color: colors.textSecondary, fontWeight: fontWeight.semibold },
    primaryBtn: { flex: 1.4, paddingVertical: 14, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.primary },
    primaryText: { color: colors.onPrimary, fontWeight: fontWeight.bold },
  })

  const n = members.length
  const [revealed, setRevealed] = useState<Record<string, number>>({})
  const [done, setDone] = useState(false)
  const [running, setRunning] = useState(false)
  const angle = useRef(new Animated.Value(0)).current   // 금화 포인터 각도(도)
  const pops = useRef<Record<string, Animated.Value>>({}).current
  const finale = useRef(new Animated.Value(0)).current

  members.forEach((m) => { if (!pops[m.id]) pops[m.id] = new Animated.Value(1) })

  // 멤버별 원 위 좌표 (12시 방향부터 시계 방향)
  const seats = useMemo(() => members.map((m, i) => {
    const a = (-90 + (360 / n) * i) * Math.PI / 180
    return { id: m.id, x: Math.cos(a) * RING_R, y: Math.sin(a) * RING_R, deg: -90 + (360 / n) * i }
  }), [members, n])

  useEffect(() => {
    if (!visible) { setRevealed({}); setDone(false); setRunning(false); angle.setValue(0); finale.setValue(0); return }
    if (n === 0 || order.length === 0) return
    let cancelled = false
    setRunning(true)
    const run = async () => {
      let current = -90
      for (let k = 0; k < order.length; k++) {
        if (cancelled) return
        const seat = seats.find((s) => s.id === order[k])!
        // 첫 번째는 2바퀴 반, 뒤로 갈수록 짧게. 항상 시계방향으로 돈다.
        const laps = Math.max(1, 3 - k)
        let target = seat.deg
        while (target <= current) target += 360
        target += 360 * (laps - 1)
        const duration = 1400 + laps * 500
        await new Promise<void>((res) => {
          Animated.timing(angle, { toValue: target, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => res())
        })
        if (cancelled) return
        current = target
        setRevealed((r) => ({ ...r, [order[k]]: k + 1 }))
        Animated.sequence([
          Animated.spring(pops[order[k]], { toValue: 1.35, useNativeDriver: true, speed: 30, bounciness: 14 }),
          Animated.spring(pops[order[k]], { toValue: 1, useNativeDriver: true, speed: 20 }),
        ]).start()
        await new Promise((res) => setTimeout(res, 450))
      }
      if (cancelled) return
      setDone(true); setRunning(false)
      Animated.spring(finale, { toValue: 1, useNativeDriver: true, speed: 12, bounciness: 10 }).start()
    }
    run()
    return () => { cancelled = true }
  }, [visible, order.join('|')])

  const rotate = angle.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] })

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={running ? undefined : onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{done ? t('draw.doneTitle') : t('draw.title')}</Text>
          <Text style={styles.subtitle}>{done ? t('draw.doneBody') : t('draw.body')}</Text>

          <View style={[styles.ringWrap, { width: RING_R * 2 + AVATAR + 24, height: RING_R * 2 + AVATAR + 24 }]}>
            <View style={[styles.ring, { width: RING_R * 2, height: RING_R * 2, borderRadius: RING_R }]} />

            {/* 금화 포인터: 중심에서 반지름만큼 떨어진 팔을 통째로 회전 */}
            <Animated.View style={[styles.pointerArm, { height: RING_R * 2 + AVATAR + 24, transform: [{ rotate }] }]} pointerEvents="none">
              <View style={styles.coin}><View style={styles.coinInner} /></View>
            </Animated.View>

            {seats.map((s, i) => {
              const m = members[i]
              const turn = revealed[m.id]
              return (
                <Animated.View key={m.id} style={[styles.seat, {
                  transform: [{ translateX: s.x }, { translateY: s.y }, { scale: pops[m.id] }],
                }]}>
                  <View style={[styles.avatar, { backgroundColor: PALETTE[i % PALETTE.length] }, turn != null && styles.avatarPicked]}>
                    <Text style={styles.avatarText}>{m.name?.[0]?.toUpperCase() ?? '?'}</Text>
                    {turn != null && (
                      <View style={styles.badge}><Text style={styles.badgeText}>{turn}</Text></View>
                    )}
                  </View>
                  <Text style={styles.seatName} numberOfLines={1}>{m.name}</Text>
                </Animated.View>
              )
            })}

            {done && (
              <Animated.View style={[styles.center, { transform: [{ scale: finale }] }]}>
                <Image source={ILLUSTRATIONS.completed} style={{ width: 96, height: 96 }} resizeMode="contain" />
              </Animated.View>
            )}
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={done && onRedo ? onRedo : onClose} disabled={!!saving}>
              <Text style={styles.secondaryText}>{done ? t('draw.redo') : t('common.cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryBtn, (!done || saving) && { opacity: 0.5 }]}
              disabled={!done || !!saving}
              onPress={onConfirm}
            >
              <Text style={styles.primaryText}>{saving ? t('draw.saving') : t('draw.confirm')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}

