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
  illustration: ImageSourcePropType
  title: string
  body?: string
  size?: number
  compact?: boolean
}

export default function EmptyState({ illustration, title, body, size = 148, compact }: Props) {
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
      <Image source={illustration} style={{ width: size, height: size }} resizeMode="contain" />
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
    </View>
  )
}

