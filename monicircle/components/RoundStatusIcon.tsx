import React from 'react'
import Svg, { Circle, Path } from 'react-native-svg'
import { useTheme } from '@/context/theme'

export type RoundStatus = 'done' | 'current' | 'upcoming'

/**
 * Replaces the raw system emoji (✅ 🎉 ⏳) that used to mark each row's
 * status in the rounds list -- Chloe said the stock emoji looked out of
 * place next to the app's own hand-drawn icon set (CircleIcon,
 * MemberAvatar, FloatingMascot). Same flat-clean-icon language as the
 * rest of the app instead of borrowing the OS's emoji font.
 */
export default function RoundStatusIcon({ status, size = 22 }: { status: RoundStatus; size?: number }) {
  const { colors } = useTheme()

  if (status === 'done') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={12} cy={12} r={10} fill={colors.success} opacity={0.16} />
        <Circle cx={12} cy={12} r={10} fill="none" stroke={colors.success} strokeWidth={1.6} />
        <Path d="M7.5 12.3l2.8 2.8 6-6.4" stroke={colors.success} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    )
  }

  if (status === 'current') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx={12} cy={12} r={10} fill={colors.primary} opacity={0.16} />
        <Circle cx={12} cy={12} r={10} fill="none" stroke={colors.primary} strokeWidth={1.6} />
        {/* small 4-point sparkle -- "it's happening now" without borrowing an emoji */}
        <Path
          d="M12 6.2l1.1 3.3 3.3 1.1-3.3 1.1-1.1 3.3-1.1-3.3-3.3-1.1 3.3-1.1z"
          fill={colors.primary}
        />
      </Svg>
    )
  }

  // upcoming -- same dashed-outline language as the empty seats on the
  // rotation wheel elsewhere in the app, so "not yet" reads consistently.
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle
        cx={12} cy={12} r={10}
        fill="none" stroke={colors.textLight} strokeWidth={1.6}
        strokeDasharray="2.2 3.2"
      />
    </Svg>
  )
}
