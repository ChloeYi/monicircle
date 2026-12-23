import React from 'react'
import { View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { useTheme } from '@/context/theme'
import FloatingMascot from './FloatingMascot'

const SIZE = 150
const R = 52

/**
 * Replaces the old single static "waiting to start" illustration on the
 * home empty state (no circles joined yet) -- Chloe said it read as flat
 * and lonely. Three little mascots hop around a dashed ring (same ring
 * motif as the rotation wheel elsewhere in the app), each on its own
 * staggered float cycle so the group feels alive rather than one static
 * picture.
 */
export default function EmptyCirclesScene() {
  const { colors } = useTheme()
  const positions = [
    { angle: -90, accessory: 'coin' as const, delay: 0 },
    { angle: 150, accessory: 'star' as const, delay: 350 },
    { angle: 30, accessory: 'heart' as const, delay: 700 },
  ]

  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={SIZE} height={SIZE} style={{ position: 'absolute' }}>
        <Circle
          cx={SIZE / 2} cy={SIZE / 2} r={R}
          fill="none" stroke={colors.primaryLighter} strokeWidth={2.5}
          strokeDasharray="2 7" strokeLinecap="round"
        />
      </Svg>
      {positions.map((p, i) => {
        const rad = (p.angle * Math.PI) / 180
        const mascotSize = 46
        const cx = SIZE / 2 + R * Math.cos(rad) - mascotSize / 2
        const cy = SIZE / 2 + R * Math.sin(rad) - mascotSize / 2
        return (
          <FloatingMascot
            key={i}
            size={mascotSize}
            accessory={p.accessory}
            delay={p.delay}
            flip={p.angle === 30}
            style={{ position: 'absolute', left: cx, top: cy }}
          />
        )
      })}
    </View>
  )
}
