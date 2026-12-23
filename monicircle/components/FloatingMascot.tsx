import React, { useEffect, useRef } from 'react'
import { Animated, Easing } from 'react-native'
import Svg, { Ellipse, Circle, Path } from 'react-native-svg'

export type MascotAccessory = 'none' | 'coin' | 'heart' | 'star' | 'suitcase' | 'gift'

type Props = {
  size?: number
  accessory?: MascotAccessory
  /** Flip horizontally -- handy when pairing two mascots facing each other. */
  flip?: boolean
  /** Stagger the bob/sway cycle so a row of mascots doesn't move in lockstep. */
  delay?: number
  style?: any
}

/**
 * Small vector version of the app's cream "clay" mascot (same character as
 * the login screen and the generated empty-state illustrations), for
 * scattering around screens that have real content and can't use a big
 * centred EmptyState illustration. Pure SVG + Animated -- no image asset,
 * no generation step, so it can go anywhere cheaply.
 *
 * Floats in a slow, gentle loop: a few px up/down plus a faint rotation,
 * like it's bobbing in water. `delay` staggers multiple instances so they
 * don't all move in sync.
 */
export default function FloatingMascot({ size = 56, accessory = 'none', flip = false, delay = 0, style }: Props) {
  const t = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(t, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [delay, t])

  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [0, -8] })
  const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '3deg'] })

  return (
    <Animated.View
      style={[
        { width: size, height: size, transform: [{ translateY }, { rotate }, { scaleX: flip ? -1 : 1 }] },
        style,
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 64 64">
        {/* soft contact shadow, implies it's floating above the surface */}
        <Ellipse cx={32} cy={60} rx={14} ry={3} fill="#000" opacity={0.08} />

        {/* body */}
        <Path
          d="M32 10c11 0 18 8.5 18 20s-7 20-18 20-18-8.5-18-20 7-20 18-20z"
          fill="#FFF7EC"
          stroke="#EADFC8"
          strokeWidth={1.5}
        />
        {/* tiny arms */}
        <Path d="M15 34c-3 1-5 3.5-5 6" stroke="#EADFC8" strokeWidth={3} strokeLinecap="round" fill="none" />
        <Path d="M49 34c3 1 5 3.5 5 6" stroke="#EADFC8" strokeWidth={3} strokeLinecap="round" fill="none" />
        {/* tiny feet */}
        <Ellipse cx={25} cy={49} rx={5} ry={3} fill="#EADFC8" />
        <Ellipse cx={39} cy={49} rx={5} ry={3} fill="#EADFC8" />

        {/* cheeks */}
        <Circle cx={21} cy={33} r={3.2} fill="#F7B6C2" opacity={0.7} />
        <Circle cx={43} cy={33} r={3.2} fill="#F7B6C2" opacity={0.7} />
        {/* eyes */}
        <Circle cx={26} cy={28} r={1.8} fill="#2A2A2A" />
        <Circle cx={38} cy={28} r={1.8} fill="#2A2A2A" />
        {/* smile */}
        <Path d="M26 34c2 2.4 4 3.4 6 3.4s4-1 6-3.4" stroke="#2A2A2A" strokeWidth={1.6} fill="none" strokeLinecap="round" />

        {accessory === 'coin' && (
          <>
            <Circle cx={47} cy={44} r={9} fill="#F5C242" stroke="#D8A51E" strokeWidth={1.5} />
            <Circle cx={47} cy={44} r={5.5} fill="none" stroke="#D8A51E" strokeWidth={1.2} />
          </>
        )}
        {accessory === 'heart' && (
          <Path
            d="M47 40c-2.2-2.4-6-1.4-6 1.8 0 2.6 3.5 5 6 7 2.5-2 6-4.4 6-7 0-3.2-3.8-4.2-6-1.8z"
            fill="#F06FA0"
          />
        )}
        {accessory === 'star' && (
          <Path
            d="M48 36l2 5 5.4.6-4 3.8 1 5.4-4.4-2.8-4.4 2.8 1-5.4-4-3.8 5.4-.6z"
            fill="#F2C230"
          />
        )}
        {accessory === 'suitcase' && (
          <>
            <Path d="M40 42h14a2 2 0 012 2v9a2 2 0 01-2 2H40a2 2 0 01-2-2v-9a2 2 0 012-2z" fill="#6FB7D8" />
            <Path d="M45 42v-2a2 2 0 012-2h4a2 2 0 012 2v2" stroke="#4E95B4" strokeWidth={1.4} fill="none" />
          </>
        )}
        {accessory === 'gift' && (
          <>
            <Path d="M40 44h14v9a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 0140 53z" fill="#E88AA6" />
            <Path d="M40 44h14v3H40z" fill="#D8698A" />
            <Path d="M47 44v10.5" stroke="#FFF7EC" strokeWidth={1.4} />
          </>
        )}
      </Svg>
    </Animated.View>
  )
}
