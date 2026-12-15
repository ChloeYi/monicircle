import React from 'react'
import {
  View,
  StyleSheet,
} from 'react-native'
import { Text } from './AppText'
import Svg, { Circle } from 'react-native-svg'
import { useTheme } from '@/context/theme';

export type OrbitMember = {
  id: string
  initial: string
  turnNumber: number
  isMe: boolean
}

type Props = {
  members: OrbitMember[]
  currentRound: number
  centerSub: string
}

const W = 300
const H = 240
const CX = W / 2
const CY = 130
const R = 88

/**
 * Members sit on a ring, ordered by payout turn. The current recipient is rotated to
 * the top and shown large; completed turns are filled, upcoming ones are dashed.
 * Avatars are opaque so the ring line never shows through the initials.
 */
export default function RotationOrbit({ members, currentRound, centerSub }: Props) {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    box: { width: W, height: H, alignSelf: 'center' },
    avatar: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
    initial: { fontWeight: '600' },
    center: { position: 'absolute', left: CX - 70, top: CY - 34, width: 140, alignItems: 'center' },
    centerBig: { fontSize: 40, fontWeight: '600', color: colors.text, letterSpacing: -1 },
    centerTotal: { fontSize: 22, fontWeight: '500', color: colors.textSecondary },
    centerSub: { marginTop: 4, fontSize: 15, fontWeight: '600', color: colors.primary },
  })

  const total = members.length
  if (total === 0) return null

  const sorted = [...members].sort((a, b) => a.turnNumber - b.turnNumber)
  const curIdx = Math.max(0, sorted.findIndex((m) => m.turnNumber === currentRound))
  const step = 360 / total
  const small = total > 10
  const base = small ? 30 : 40
  const big = small ? 46 : 60

  const circumference = 2 * Math.PI * R
  const arcLen = (circumference * curIdx) / total
  const startAngle = -curIdx * step - 90

  return (
    <View style={styles.box}>
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
        {curIdx > 0 && (
          <Circle
            cx={CX} cy={CY} r={R} fill="none"
            stroke={colors.primary} strokeWidth={4} strokeLinecap="round"
            strokeDasharray={`${arcLen} ${circumference}`}
            transform={`rotate(${startAngle} ${CX} ${CY})`}
          />
        )}
      </Svg>

      {sorted.map((m, i) => {
        const angle = ((i - curIdx) * step - 90) * (Math.PI / 180)
        const x = CX + R * Math.cos(angle)
        const y = CY + R * Math.sin(angle)
        const isCurrent = i === curIdx
        const isPast = i < curIdx
        const size = isCurrent ? big : base
        return (
          <View
            key={m.id}
            style={[
              styles.avatar,
              { left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2 },
              isCurrent
                ? { backgroundColor: colors.primary }
                : isPast
                ? { backgroundColor: colors.primaryLighter, borderWidth: 1.5, borderColor: colors.primary }
                : { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', borderStyle: 'dashed' },
              m.isMe && !isCurrent && { borderColor: colors.text, borderStyle: 'solid', borderWidth: 2 },
            ]}
          >
            <Text
              style={[
                styles.initial,
                { fontSize: isCurrent ? (m.initial.length > 1 ? 17 : 20) : small ? 13 : 16 },
                isCurrent ? { color: colors.onPrimary } : { color: colors.text },
              ]}
            >
              {m.initial}
            </Text>
          </View>
        )
      })}

      <View style={styles.center} pointerEvents="none">
        <Text style={styles.centerBig}>
          {currentRound}
          <Text style={styles.centerTotal}> / {total}</Text>
        </Text>
        <Text style={styles.centerSub}>{centerSub}</Text>
      </View>
    </View>
  )
}

