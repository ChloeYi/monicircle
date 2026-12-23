import React from 'react'
import { View, Image, StyleSheet, type ImageSourcePropType } from 'react-native'
import { Text } from './AppText'
import { useTheme } from '@/context/theme';
import { spacing, fontSize } from '@/constants/theme'

/**
 * 빈 화면 한 칸. 그림 + 제목 + (선택) 설명.
 *
 * 그림은 `assets/illustrations/` 의 3D 마스코트다. 번들 크기를 생각해 480px 로
 * 넣어 뒀으므로 size 를 그보다 크게 주지 말 것 (흐려진다).
 */
export const ILLUSTRATIONS = {
  emptyCircles: require('../assets/illustrations/empty-circles.png'),
  emptyCalendar: require('../assets/illustrations/empty-calendar.png'),
  emptyNotice: require('../assets/illustrations/empty-notice.png'),
  allApproved: require('../assets/illustrations/all-approved.png'),
  myTurn: require('../assets/illustrations/my-turn.png'),
  proof: require('../assets/illustrations/proof.png'),
  completed: require('../assets/illustrations/completed.png'),
  invite: require('../assets/illustrations/invite.png'),
  hello: require('../assets/illustrations/hello.png'),
  sleep: require('../assets/illustrations/sleep.png'),
} as const

type Props = {
  // Either a static illustration image, or a live `scene` (e.g. animated
  // mascots) to render in its place. Pass one or the other.
  illustration?: ImageSourcePropType
  scene?: React.ReactNode
  title: string
  body?: string
  size?: number
  compact?: boolean
}

export default function EmptyState({ illustration, scene, title, body, size = 128, compact }: Props) {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    wrap: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: spacing.xl,
      gap: spacing.sm,
    },
    compact: { paddingVertical: spacing.lg },
    title: {
      fontSize: fontSize.md,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'center',
    },
    body: {
      fontSize: fontSize.sm,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
      paddingHorizontal: spacing.lg,
    },
  })

  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      {/* The artwork has its own pale backdrop baked in, so it's masked to a
          circle -- a square block of light grey reads as a bug on dark theme. */}
      {scene ? (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          {scene}
        </View>
      ) : (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Image
            source={illustration}
            style={{ width: size * 1.02, height: size * 1.02 }}
            resizeMode="cover"
          />
        </View>
      )}
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
    </View>
  )
}

