import React, { useRef, useState } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../components/AppText'
import Svg, {
  Circle, Rect, Path, G, Line, Defs, LinearGradient, Stop,
} from 'react-native-svg'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useRouter } from 'expo-router'
import { useTheme } from '@/context/theme';
import { t } from '@/i18n'
import { ILLUSTRATIONS as MASCOT } from '@/components/EmptyState'

const { width, height } = Dimensions.get('window')

const SLIDES = [
  { key: 'what',   badge: t('onboarding.whatBadge'),   headline: t('onboarding.whatHeadline'),   body: t('onboarding.whatBody') },
  { key: 'how',    badge: t('onboarding.howBadge'),    headline: t('onboarding.howHeadline'),    body: t('onboarding.howBody') },
  { key: 'manage', badge: t('onboarding.manageBadge'), headline: t('onboarding.manageHeadline'), body: t('onboarding.manageBody') },
]

// ── Per-slide illustrations ───────────────────────────────────────────────────

function IllustrationWhat() {
  const { colors, tones } = useTheme()
  return (
    <Svg width={220} height={220} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id="bg0" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors.primaryBg} />
          <Stop offset="1" stopColor={colors.primaryLighter} />
        </LinearGradient>
      </Defs>
      <Circle cx={110} cy={110} r={100} fill="url(#bg0)" />
      {/* Center circle — the pot */}
      <Circle cx={110} cy={110} r={28} fill={colors.primary} />
      <Circle cx={110} cy={110} r={22} fill={colors.primaryLight} />
      {/* ₩ symbol */}
      <Path d="M102 107 L110 120 L118 107" stroke={colors.onPrimary} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <Line x1="104" y1="112" x2="116" y2="112" stroke={colors.onPrimary} strokeWidth={2} />
      <Line x1="104" y1="116" x2="116" y2="116" stroke={colors.onPrimary} strokeWidth={2} />
      {/* Member avatars around the ring */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i / 6) * 2 * Math.PI - Math.PI / 2
        const rx = 110 + Math.cos(angle) * 68
        const ry = 110 + Math.sin(angle) * 68
        const isActive = i === 0
        return (
          <G key={i}>
            <Circle cx={rx} cy={ry} r={isActive ? 22 : 18} fill={isActive ? colors.primary : colors.surface} stroke={isActive ? colors.primary : colors.primaryLighter} strokeWidth={2} />
            <Circle cx={rx} cy={ry - 5} r={5} fill={isActive ? colors.onPrimary : colors.primaryLighter} />
            <Path
              d={`M${rx - 8} ${ry + 10} Q${rx} ${ry + 2} ${rx + 8} ${ry + 10}`}
              stroke={isActive ? colors.onPrimary : colors.primaryLighter}
              strokeWidth={2}
              fill="none"
            />
          </G>
        )
      })}
      {/* Connecting dots to center */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i / 6) * 2 * Math.PI - Math.PI / 2
        const rx = 110 + Math.cos(angle) * 44
        const ry = 110 + Math.sin(angle) * 44
        return <Circle key={i} cx={rx} cy={ry} r={3} fill={i === 0 ? colors.primary : tones.blue.fg} opacity={0.6} />
      })}
    </Svg>
  )
}

function IllustrationHow() {
  const { colors, tones } = useTheme()
  return (
    <Svg width={220} height={220} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={tones.green.bg} />
          <Stop offset="1" stopColor={tones.green.bg} />
        </LinearGradient>
      </Defs>
      <Circle cx={110} cy={110} r={100} fill="url(#bg1)" />
      {/* Calendar card */}
      <Rect x={55} y={55} width={110} height={110} rx={14} fill={colors.surface} stroke={tones.green.fg} strokeWidth={2} />
      <Rect x={55} y={55} width={110} height={30} rx={14} fill={tones.green.fg} />
      <Rect x={55} y={70} width={110} height={15} fill={tones.green.fg} />
      {/* Calendar header text */}
      <Rect x={75} y={63} width={70} height={8} rx={4} fill={tones.green.fg} />
      {/* Grid */}
      {[0, 1, 2, 3, 4].map((row) =>
        [0, 1, 2, 3, 4, 5, 6].map((col) => {
          const cx = 68 + col * 14
          const cy = 102 + row * 14
          const isHighlight = row === 1 && col === 3
          const isPast = row === 0 || (row === 1 && col < 3)
          return (
            <Circle
              key={`${row}-${col}`}
              cx={cx} cy={cy} r={5}
              fill={isHighlight ? tones.green.fg : isPast ? tones.green.bg : colors.grayBg}
              stroke={isHighlight ? tones.green.text : 'none'}
              strokeWidth={1}
            />
          )
        })
      )}
      {/* Checkmark on highlighted day */}
      <Path d="M105 98 L108 102 L115 94" stroke={colors.onPrimary} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* Money stack on right */}
      {[0, 1, 2].map((i) => (
        <Rect key={i} x={148 + i * 3} y={148 - i * 5} width={32} height={20} rx={4} fill={[tones.green.text, tones.green.fg, tones.green.fg][i]} opacity={0.9} />
      ))}
    </Svg>
  )
}

function IllustrationManage() {
  const { colors, tones } = useTheme()
  return (
    <Svg width={220} height={220} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={tones.violet.bg} />
          <Stop offset="1" stopColor={tones.violet.bg} />
        </LinearGradient>
      </Defs>
      <Circle cx={110} cy={110} r={100} fill="url(#bg2)" />
      {/* Phone outline */}
      <Rect x={70} y={45} width={80} height={130} rx={14} fill={colors.surface} stroke={tones.violet.fg} strokeWidth={2} />
      <Circle cx={110} cy={58} r={4} fill={tones.violet.fg} />
      <Rect x={100} y={56} width={20} height={4} rx={2} fill={tones.violet.fg} />
      {/* Screen content rows */}
      {/* Row 1 — proof uploaded */}
      <Rect x={80} y={72} width={60} height={22} rx={6} fill={tones.green.bg} />
      <Circle cx={91} cy={83} r={7} fill={tones.green.fg} />
      <Path d="M88 83 L90 86 L95 80" stroke={colors.onPrimary} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x={102} y={78} width={30} height={4} rx={2} fill={tones.green.text} />
      <Rect x={102} y={85} width={20} height={3} rx={1.5} fill={tones.green.fg} />
      {/* Row 2 — vote */}
      <Rect x={80} y={100} width={60} height={22} rx={6} fill={tones.orange.bg} />
      <Circle cx={91} cy={111} r={7} fill={tones.orange.fg} />
      <Path d="M88 112 L91 108 L94 112 L91 115 Z" fill={colors.onPrimary} />
      <Rect x={102} y={106} width={28} height={4} rx={2} fill={tones.orange.text} />
      <Rect x={102} y={113} width={18} height={3} rx={1.5} fill={tones.orange.fg} />
      {/* Row 3 — notification bell */}
      <Rect x={80} y={128} width={60} height={22} rx={6} fill={tones.violet.bg} />
      <Circle cx={91} cy={139} r={7} fill={tones.violet.fg} />
      <Path d="M91 134 Q96 136 95 141 L87 141 Q86 136 91 134 Z" fill={colors.onPrimary} />
      <Circle cx={91} cy={143} r={2} fill={colors.onPrimary} />
      <Rect x={102} y={134} width={25} height={4} rx={2} fill={tones.violet.text} />
      <Rect x={102} y={141} width={15} height={3} rx={1.5} fill={tones.violet.fg} />
      {/* Shield badge */}
      <Path d="M155 60 Q165 60 165 70 L165 80 Q165 90 155 95 Q145 90 145 80 L145 70 Q145 60 155 60 Z" fill={tones.violet.fg} />
      <Path d="M150 77 L153 81 L161 73" stroke={colors.onPrimary} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

// 슬라이드 그림은 마스코트 사진으로 바꿨다. 아래 SVG 일러스트 함수들은 더 이상
// 쓰지 않지만 되돌릴 수 있게 남겨 둔다.
const MASCOT_SLIDES = [MASCOT.hello, MASCOT.myTurn, MASCOT.proof]
const ILLUSTRATIONS = [IllustrationWhat, IllustrationHow, IllustrationManage]
const ACCENT_BG = ['#DCEEFF', '#DCEEFF', '#DCEEFF']

// ── Slide component ───────────────────────────────────────────────────────────

function Slide({ item, index, styles, accent, accentBg }: {
  item: typeof SLIDES[0]; index: number; styles: any; accent: string[]; accentBg: string[]
}) {
  return (
    <View style={[styles.slide, { width }]}>
      <View style={[styles.illuWrap, { backgroundColor: accentBg[index] }]}>
        <Image source={MASCOT_SLIDES[index]} style={{ width: 220, height: 220 }} resizeMode="contain" />
      </View>
      <View style={[styles.badgeWrap, { backgroundColor: accent[index] + '18' }]}>
        <Text style={[styles.badge, { color: accent[index] }]}>{item.badge}</Text>
      </View>
      <Text style={styles.headline}>{item.headline}</Text>
      <Text style={styles.body}>{item.body}</Text>
    </View>
  )
}

function buildOnboardingStyles(colors: any) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 24,
      paddingTop: 8,
      paddingBottom: 4,
      minHeight: 44,
    },
    skipText: {
      fontSize: 17,
      color: colors.textSecondary,
    },
    slide: {
      paddingHorizontal: 32,
      paddingTop: 16,
      alignItems: 'center',
      gap: 20,
    },
    illuWrap: {
      width: 220,
      height: 220,
      borderRadius: 110,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    badgeWrap: {
      paddingHorizontal: 14,
      paddingVertical: 5,
      borderRadius: 20,
    },
    badge: {
      fontSize: 15,
      fontWeight: '600',
      letterSpacing: 0.3,
    },
    headline: {
      fontSize: 29,
      fontWeight: '700',
      color: colors.text,
      textAlign: 'center',
      lineHeight: 38,
    },
    body: {
      fontSize: 17,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 22,
    },
    dots: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 20,
    },
    dot: {
      height: 8,
      borderRadius: 4,
    },
    dotActive: {
      width: 24,
    },
    dotInactive: {
      width: 8,
      backgroundColor: colors.borderLight,
    },
    bottomBar: {
      paddingHorizontal: 24,
      paddingBottom: 24,
    },
    btn: {
      borderRadius: 14,
      paddingVertical: 16,
      alignItems: 'center',
    },
    btnText: {
      fontSize: 17,
      fontWeight: '600',
      color: colors.onPrimary,
      letterSpacing: 0.3,
    },
  });
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const { colors, tones } = useTheme();
  const styles = buildOnboardingStyles(colors);
  const ACCENT = [colors.primary, colors.primary, colors.primary]

  const router = useRouter()
  const listRef = useRef<FlatList<typeof SLIDES[number]> | null>(null)
  const [current, setCurrent] = useState(0)

  async function finish() {
    await AsyncStorage.setItem('onboarding_v1', 'done')
    router.replace('/(auth)/login')
  }

  function next() {
    const nextIndex = Math.min(current + 1, SLIDES.length - 1)

    if (current < SLIDES.length - 1) {
      setCurrent(nextIndex)
      listRef.current?.scrollToOffset({ offset: width * nextIndex, animated: true })
    } else {
      finish()
    }
  }

  const isLast = current === SLIDES.length - 1

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      {/* Skip */}
      <View style={styles.topBar}>
        <View style={{ flex: 1 }} />
        {!isLast && (
          <TouchableOpacity onPress={finish} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={styles.skipText}>{t('onboarding.skip')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Slides */}
      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        renderItem={({ item, index }) => <Slide item={item} index={index} styles={styles} accent={ACCENT} accentBg={ACCENT_BG} />}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        onMomentumScrollEnd={(e) => {
          const index = Math.round(e.nativeEvent.contentOffset.x / width)
          setCurrent(index)
        }}
      />

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i === current
                ? [styles.dotActive, { backgroundColor: ACCENT[current] }]
                : styles.dotInactive,
            ]}
          />
        ))}
      </View>

      {/* CTA */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: ACCENT[current] }]}
          onPress={next}
          activeOpacity={0.85}
        >
          <Text style={styles.btnText}>
            {isLast ? t('onboarding.start') : t('onboarding.next')}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

