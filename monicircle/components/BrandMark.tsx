import React from 'react'
import Svg, { Circle } from 'react-native-svg'
import { useTheme } from '@/context/theme'

/**
 * 모니서클 로고 마크.
 *
 * 도형은 랜딩 페이지(public/index.html)의 SVG 와 같다. 앱과 웹에서 서로 다른
 * 로고가 보이던 것을 하나로 맞추려고 여기로 옮겼고, 좌표는 그쪽 viewBox
 * (0 0 40 40)를 그대로 쓴다.
 *
 * 색은 웹의 고정값이 아니라 앱 팔레트에서 가져온다. 다크/라이트 테마를 따라가야
 * 하기 때문이고, 그래서 같은 그림이 테마마다 다른 색으로 나온다.
 *
 * 그림이 뜻하는 것: 링은 계 모임, 점은 계원, 큰 점 하나가 이번 회차 수령자다.
 * 그래서 점 하나만 색이 다르고 조금 크다.
 */
export default function BrandMark({
  size = 40,
  ring,
  dot,
  active,
}: {
  size?: number
  /** 링 색. 진한 배경 위에 올릴 때 colors.onPrimary 를 넘겨 쓴다. */
  ring?: string
  /** 아직 차례가 아닌 계원. */
  dot?: string
  /** 이번 회차 수령자. */
  active?: string
}) {
  const { colors } = useTheme()
  const ringColor = ring ?? colors.primary
  const dotColor = dot ?? colors.primaryLight
  const activeColor = active ?? colors.danger
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx={20} cy={20} r={17} stroke={ringColor} strokeWidth={3.4} fill="none" />
      <Circle cx={20} cy={4.5} r={4} fill={activeColor} />
      <Circle cx={35.5} cy={20} r={3.2} fill={dotColor} />
      <Circle cx={20} cy={35.5} r={3.2} fill={dotColor} />
      <Circle cx={4.5} cy={20} r={3.2} fill={dotColor} />
    </Svg>
  )
}
