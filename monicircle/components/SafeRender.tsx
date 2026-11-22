import React from 'react'

type Props = { children: React.ReactNode }
type State = { failed: boolean }

/**
 * 자식 컴포넌트가 렌더 중 에러를 던져도 화면 전체가 죽지 않도록 감싸는 에러 바운더리.
 * 광고 배너처럼 외부 SDK에 의존하는 선택적 UI에 사용.
 */
export default class SafeRender extends React.Component<Props, State> {
  state: State = { failed: false }
  static getDerivedStateFromError(): State { return { failed: true } }
  componentDidCatch() { /* 조용히 무시 — 선택적 UI라 로그만 생략 */ }
  render() {
    if (this.state.failed) return null
    return this.props.children as React.ReactElement
  }
}
