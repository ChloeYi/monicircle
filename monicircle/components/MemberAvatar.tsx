import React from 'react'
import Svg, { Circle, Path } from 'react-native-svg'

/**
 * Tiny hand-drawn face avatar for a circle member -- same cream-mascot
 * spirit as the app icon, but a flat color disc so a list of them reads as
 * distinct people at a glance. No photo needed (sample data has none), and
 * it reads friendlier than bare initials.
 *
 * Colour cycles through this fixed set so the same index always gets the
 * same colour, independent of any single screen's own palette.
 */
const PALETTE = [
  '#378ADD', '#00CEC9', '#2E7D32', '#FF9800', '#F5A623',
  '#E17055', '#E53935', '#EC4899', '#7E57C2', '#64748B',
]

export default function MemberAvatar({ seed, size = 32 }: { seed: number; size?: number }) {
  const bg = PALETTE[((seed % PALETTE.length) + PALETTE.length) % PALETTE.length]
  // A few expression variants so a whole list doesn't look stamped from one face.
  const variant = seed % 3

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Circle cx={16} cy={16} r={16} fill={bg} />
      <Circle cx={16} cy={17.5} r={11} fill="#FFFFFF" fillOpacity={0.94} />
      {/* cheeks */}
      <Circle cx={9.5} cy={19.5} r={2.1} fill={bg} fillOpacity={0.35} />
      <Circle cx={22.5} cy={19.5} r={2.1} fill={bg} fillOpacity={0.35} />
      {/* eyes */}
      <Circle cx={12.2} cy={15.6} r={1.3} fill="#2A2A2A" />
      <Circle cx={19.8} cy={15.6} r={1.3} fill="#2A2A2A" />
      {/* mouth: smile / open smile / flat, picked by variant */}
      {variant === 0 && (
        <Path d="M12.5 19.8c1.1 1.3 2.4 1.9 3.5 1.9s2.4-.6 3.5-1.9" stroke="#2A2A2A" strokeWidth={1.3} fill="none" strokeLinecap="round" />
      )}
      {variant === 1 && (
        <Path d="M13 19.5c.9 1.8 2 2.6 3 2.6s2.1-.8 3-2.6" stroke="#2A2A2A" strokeWidth={1.3} fill="#2A2A2A" fillOpacity={0.12} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {variant === 2 && (
        <Path d="M12.8 20.2h6.4" stroke="#2A2A2A" strokeWidth={1.3} strokeLinecap="round" />
      )}
    </Svg>
  )
}
