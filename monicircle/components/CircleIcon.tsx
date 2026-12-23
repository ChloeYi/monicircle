import React from 'react'
import Svg, { Circle, Path, G, Ellipse } from 'react-native-svg'
import { useTheme } from '@/context/theme'

/**
 * Hand-drawn icon set for circles.
 *
 * Emoji were drawn by the operating system, so the same circle looked different
 * on iOS, Android and the web, and browsers rendered them as muddy 3D blobs.
 * These are plain SVG instead.
 *
 * House style, so a row of them reads as one family:
 *   - 24x24 grid, shapes kept inside a 3-unit margin
 *   - one stroke weight, round caps and joins everywhere
 *   - duotone: a soft wash fills the body, the tint draws the outline
 *   - one small solid accent per icon for a bit of life
 *
 * `tint` is the strong tone, `wash` the soft fill behind it; both fall back to
 * the brand colour so a caller can just pass a name.
 */
export const CIRCLE_ICONS = [
  'savings', 'home', 'shop', 'key',
  'ring', 'baby', 'graduation', 'cake',
  'plane', 'beach', 'golf', 'car',
  'people', 'cheers', 'coffee', 'party',
  'book', 'ball', 'paint', 'paw',
  'heart', 'star',
] as const

export type CircleIconName = (typeof CIRCLE_ICONS)[number]

const ICON_SET = new Set<string>(CIRCLE_ICONS as readonly string[])

/** Each icon's own signature colour, used when the caller doesn't force a tint. */
const ICON_COLORS: Record<CircleIconName, string> = {
  savings: '#E3A62F',
  home: '#4C8BF5',
  shop: '#FF8A3D',
  key: '#B08B2E',
  ring: '#E08FB0',
  baby: '#8FC1E3',
  graduation: '#3B5A8C',
  cake: '#F06FA0',
  plane: '#4FB4D8',
  beach: '#3FB6A8',
  golf: '#3F9142',
  car: '#E05A4E',
  people: '#8066D1',
  cheers: '#D4943D',
  coffee: '#8B5A3C',
  party: '#D667C2',
  book: '#5C6BC0',
  ball: '#4CAF6D',
  paint: '#E0527A',
  paw: '#A9774F',
  heart: '#E25C72',
  star: '#F2C230',
}

/** True when a stored value is one of these icons rather than a legacy emoji. */
export function isCircleIconName(value?: string | null): value is CircleIconName {
  return !!value && ICON_SET.has(value)
}

type Props = {
  name: CircleIconName
  size?: number
  /** Strong tone: outlines and accents. */
  tint?: string
  /** Soft tone: the fill behind the outline. */
  wash?: string
}

export default function CircleIcon({ name, size = 24, tint, wash }: Props) {
  const { colors } = useTheme()
  const c = tint ?? ICON_COLORS[name] ?? colors.primary
  const w = wash ?? c + '2E'
  const paper = colors.surface

  const shapes: Record<CircleIconName, React.ReactNode> = {
    // --- money and property -------------------------------------------------
    savings: (
      <G>
        <Path d="M4 13.6c0-3.3 3.6-6 8-6s8 2.7 8 6v2.6a1.8 1.8 0 0 1-1.8 1.8h-.9v1.6h-3v-1.6H9.7v1.6h-3v-1.6h-.9A1.8 1.8 0 0 1 4 16.2z" fill={w} stroke={c} />
        <Path d="M14.8 8.4c.5-1.5 1.9-2.5 3.4-2.5-.4 1-.3 2 .2 2.9" fill={paper} stroke={c} />
        <Path d="M9.6 6.1h4.8" stroke={c} />
        <Circle cx={8} cy={13.2} r={1.1} fill={c} />
      </G>
    ),
    home: (
      <G>
        <Path d="M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" fill={w} stroke={c} />
        <Path d="M9.8 20.5v-5.2a2.2 2.2 0 0 1 4.4 0v5.2" fill={paper} stroke={c} />
        <Circle cx={13.3} cy={17.9} r={0.85} fill={c} />
      </G>
    ),
    shop: (
      <G>
        <Path d="M5 10.5h14V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19z" fill={w} stroke={c} />
        <Path d="M3.5 10.5 5.2 5.2a1 1 0 0 1 1-.7h11.6a1 1 0 0 1 1 .7l1.7 5.3a2.6 2.6 0 0 1-4.3 0 2.6 2.6 0 0 1-4.2 0 2.6 2.6 0 0 1-4.2 0 2.6 2.6 0 0 1-4.3 0z" fill={paper} stroke={c} />
        <Path d="M9.8 20.5v-4.8h4.4v4.8" fill={w} stroke={c} />
      </G>
    ),
    key: (
      <G>
        <Circle cx={8.6} cy={8.6} r={4.6} fill={w} stroke={c} />
        <Circle cx={8.6} cy={8.6} r={1.5} fill={paper} stroke={c} />
        <Path d="m11.9 11.9 7.6 7.6" stroke={c} />
        <Path d="m15.6 15.6 2.1-2.1M18.1 18.1l1.9-1.9" stroke={c} />
      </G>
    ),

    // --- life events --------------------------------------------------------
    ring: (
      <G>
        <Circle cx={12} cy={15.2} r={5.3} fill={w} stroke={c} />
        <Circle cx={12} cy={15.2} r={2.2} fill={paper} stroke={c} />
        <Path d="M12 3.6 15 7l-3 2.9L9 7z" fill={paper} stroke={c} />
        <Path d="M9 7h6" stroke={c} />
      </G>
    ),
    baby: (
      <G>
        <Circle cx={12} cy={9.6} r={5.8} fill={w} stroke={c} />
        <Path d="M12 3.8c1 0 1.7-.7 1.7-1.6" stroke={c} />
        <Circle cx={9.9} cy={9.4} r={0.95} fill={c} />
        <Circle cx={14.1} cy={9.4} r={0.95} fill={c} />
        <Path d="M10.3 12.2c1.1.9 2.3.9 3.4 0" stroke={c} />
        <Path d="M5.2 20.5c1.3-2.2 3.9-3.6 6.8-3.6s5.5 1.4 6.8 3.6" fill={paper} stroke={c} />
      </G>
    ),
    graduation: (
      <G>
        <Path d="M12 4.3 21 9l-9 4.7L3 9z" fill={w} stroke={c} />
        <Path d="M6.8 11.3v4.9c0 1.5 2.3 2.6 5.2 2.6s5.2-1.1 5.2-2.6v-4.9" fill={paper} stroke={c} />
        <Path d="M20.4 9.3v5" stroke={c} />
        <Circle cx={20.4} cy={15.4} r={1.1} fill={c} />
      </G>
    ),
    cake: (
      <G>
        <Path d="M4.6 13.4a2 2 0 0 1 2-2h10.8a2 2 0 0 1 2 2v5.1a2 2 0 0 1-2 2H6.6a2 2 0 0 1-2-2z" fill={w} stroke={c} />
        <Path d="M4.6 15.8c1.9 1.5 3.3 1.5 4.9 0s3.1-1.5 4.9 0 3.1 1.5 5 0" stroke={c} />
        <Path d="M12 8.4v3M8.6 9.4v2M15.4 9.4v2" stroke={c} />
        <Circle cx={12} cy={7} r={1.2} fill={c} />
      </G>
    ),

    // --- travel and leisure -------------------------------------------------
    plane: (
      <G>
        <Path d="M12 2.9c1.2 0 2.1 1.2 2.1 2.6v3.2l6.4 3.8v2.4l-6.4-1.9v3.4l2.2 1.7v1.9L12 19l-4.3 1v-1.9l2.2-1.7V13l-6.4 1.9v-2.4l6.4-3.8V5.5C9.9 4.1 10.8 2.9 12 2.9z" fill={w} stroke={c} />
        <Circle cx={12} cy={6.4} r={0.9} fill={c} />
      </G>
    ),
    beach: (
      <G>
        <Path d="M12 4.6c4.2 0 7.6 2.8 7.6 5H4.4c0-2.2 3.4-5 7.6-5z" fill={w} stroke={c} />
        <Path d="M8.8 9.6C9.2 6.4 10.5 4.6 12 4.6s2.8 1.8 3.2 5" stroke={c} />
        <Path d="M12 9.6v9.2" stroke={c} />
        <Path d="M3.6 20.6c1.7-1.4 3.4-1.4 5.1 0s3.5 1.4 5.2 0 3.4-1.4 5.1 0" stroke={c} />
        <Circle cx={12} cy={3.4} r={1} fill={c} />
      </G>
    ),
    golf: (
      <G>
        <Path d="M8 20.2V3.9" stroke={c} />
        <Path d="M8 4.4 17.4 7.6 8 10.8z" fill={w} stroke={c} />
        <Circle cx={15.4} cy={18.4} r={2.4} fill={paper} stroke={c} />
        <Path d="M5 20.6h6" stroke={c} />
        <Circle cx={14.7} cy={17.7} r={0.7} fill={c} />
      </G>
    ),
    car: (
      <G>
        <Path d="M3.8 16.6v-3.1l2-4.6a2 2 0 0 1 1.8-1.3h8.8a2 2 0 0 1 1.8 1.3l2 4.6v3.1a1.4 1.4 0 0 1-1.4 1.4H5.2a1.4 1.4 0 0 1-1.4-1.4z" fill={w} stroke={c} />
        <Path d="M5.4 13.4h13.2" stroke={c} />
        <Circle cx={7.8} cy={18} r={2} fill={paper} stroke={c} />
        <Circle cx={16.2} cy={18} r={2} fill={paper} stroke={c} />
        <Circle cx={7.8} cy={18} r={0.7} fill={c} />
        <Circle cx={16.2} cy={18} r={0.7} fill={c} />
      </G>
    ),

    // --- together -----------------------------------------------------------
    people: (
      <G>
        <Circle cx={9.2} cy={8.4} r={3.5} fill={w} stroke={c} />
        <Path d="M3.4 20c0-3.2 2.6-5.4 5.8-5.4S15 16.8 15 20z" fill={w} stroke={c} />
        <Circle cx={16.6} cy={9.6} r={2.7} fill={paper} stroke={c} />
        <Path d="M16.2 14.8c2.6.2 4.4 2.2 4.4 5.2" stroke={c} />
      </G>
    ),
    cheers: (
      <G>
        <Path d="M4.4 4.6h6.2l-1 9.1a2.1 2.1 0 0 1-4.2 0z" fill={w} stroke={c} />
        <Path d="M13.4 4.6h6.2l-1 9.1a2.1 2.1 0 0 1-4.2 0z" fill={paper} stroke={c} />
        <Path d="M7.5 16v4.4M16.5 16v4.4M5.3 20.4h4.4M14.3 20.4h4.4" stroke={c} />
        <Circle cx={12} cy={5.4} r={1} fill={c} />
      </G>
    ),
    coffee: (
      <G>
        <Path d="M4.4 8.6h11.8v5.9a4.2 4.2 0 0 1-4.2 4.2H8.6a4.2 4.2 0 0 1-4.2-4.2z" fill={w} stroke={c} />
        <Path d="M16.4 10.3h1.8a2.3 2.3 0 0 1 0 4.6h-1.8" fill={paper} stroke={c} />
        <Path d="M4 20.6h13" stroke={c} />
        <Path d="M8.6 3.6v2.2M12.4 3.6v2.2" stroke={c} />
      </G>
    ),
    party: (
      <G>
        <Path d="M3.6 20.4 8 9.4l6.6 6.6z" fill={w} stroke={c} />
        <Path d="M14.6 4.4v2.2M19.3 6.1l-1.6 1.6M20.4 11h-2.2" stroke={c} />
        <Circle cx={16.9} cy={12.6} r={1.1} fill={c} />
        <Circle cx={11.6} cy={5.6} r={1.1} fill={c} />
      </G>
    ),

    // --- everything else ----------------------------------------------------
    book: (
      <G>
        <Path d="M3.6 5.4h6.2a2.4 2.4 0 0 1 2.2 2.4v11.6a2 2 0 0 0-2-1.8H3.6z" fill={w} stroke={c} />
        <Path d="M20.4 5.4h-6.2A2.4 2.4 0 0 0 12 7.8v11.6a2 2 0 0 1 2-1.8h6.4z" fill={paper} stroke={c} />
        <Path d="M15.4 9.8h3M15.4 12.6h3" stroke={c} opacity={0.5} />
      </G>
    ),
    ball: (
      <G>
        <Circle cx={12} cy={12} r={8.4} fill={w} stroke={c} />
        <Path d="m12 7.2 3.7 2.7-1.4 4.4H9.7L8.3 9.9z" fill={c} />
        <Path d="M12 3.6v3.6M4.4 9.4l3.9.5M19.6 9.4l-3.9.5M7.4 19.8l2.3-5.5M16.6 19.8l-2.3-5.5" stroke={c} />
      </G>
    ),
    paint: (
      <G>
        <Path d="M12 3.4c5 0 8.6 3.5 8.6 7.7 0 2.6-2 4-4.1 4h-1.6a2 2 0 0 0-2 2c0 .5.2.9.5 1.3.3.4.5.8.5 1.2 0 1.2-1 2-2.2 2-5 0-8.9-4-8.9-9.1s3.9-9.1 9.2-9.1z" fill={w} stroke={c} />
        <Circle cx={8.2} cy={10.2} r={1.2} fill="#E05A4E" />
        <Circle cx={12} cy={7.6} r={1.2} fill="#4C8BF5" />
        <Circle cx={15.8} cy={10.2} r={1.2} fill="#F2C230" />
      </G>
    ),
    paw: (
      <G>
        <Ellipse cx={6.6} cy={9.4} rx={2.2} ry={2.8} fill={w} stroke={c} />
        <Ellipse cx={17.4} cy={9.4} rx={2.2} ry={2.8} fill={w} stroke={c} />
        <Ellipse cx={10.2} cy={6} rx={2.1} ry={2.6} fill={paper} stroke={c} />
        <Ellipse cx={13.8} cy={6} rx={2.1} ry={2.6} fill={paper} stroke={c} />
        <Path d="M12 12.4c3.2 0 5.8 2.1 5.8 4.6 0 2.1-1.9 3.3-3.8 3.3h-4c-1.9 0-3.8-1.2-3.8-3.3 0-2.5 2.6-4.6 5.8-4.6z" fill={w} stroke={c} />
      </G>
    ),
    heart: (
      <G>
        <Path d="M12 20.2S4.2 15.4 4.2 10.4A4.4 4.4 0 0 1 12 7.8a4.4 4.4 0 0 1 7.8 2.6c0 5-7.8 9.8-7.8 9.8z" fill={w} stroke={c} />
        <Path d="M8.3 9.8a2.4 2.4 0 0 1 2-1.5" stroke={paper} />
      </G>
    ),
    star: (
      <G>
        <Path d="m12 3.4 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 10l6.2-.9z" fill={w} stroke={c} />
        <Circle cx={12} cy={12.4} r={1.1} fill={c} />
      </G>
    ),
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G fill="none" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
        {shapes[name]}
      </G>
    </Svg>
  )
}
