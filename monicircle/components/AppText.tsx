import React from 'react'
import {
  Text as RNText,
  TextInput as RNTextInput,
  StyleSheet,
  type TextProps,
  type TextInputProps,
} from 'react-native'

/**
 * Android cannot synthesise weights for a custom font family: asking for
 * "Pretendard" at fontWeight 600 just renders the regular face. Each weight
 * therefore ships as its own family, and these wrappers translate the
 * fontWeight already present in the app's styles into the matching family.
 *
 * fontWeight is dropped from the final style on purpose -- leaving it set
 * alongside a custom family produces faux-bold on top of an already-bold face.
 */
const FAMILY_FOR_WEIGHT: Record<string, string> = {
  '100': 'Pretendard-Regular',
  '200': 'Pretendard-Regular',
  '300': 'Pretendard-Regular',
  '400': 'Pretendard-Regular',
  normal: 'Pretendard-Regular',
  '500': 'Pretendard-Medium',
  '600': 'Pretendard-SemiBold',
  '700': 'Pretendard-Bold',
  '800': 'Pretendard-Bold',
  '900': 'Pretendard-Bold',
  bold: 'Pretendard-Bold',
}

export const PRETENDARD = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const

function withFamily(style: any) {
  const flat = StyleSheet.flatten(style) as any
  if (!flat) return { fontFamily: PRETENDARD.regular }
  const { fontWeight, ...rest } = flat
  const key = fontWeight != null ? String(fontWeight) : '400'
  return {
    ...rest,
    fontFamily: rest.fontFamily ?? FAMILY_FOR_WEIGHT[key] ?? PRETENDARD.regular,
  }
}

export function Text({ style, ...rest }: TextProps) {
  return <RNText {...rest} style={withFamily(style)} />
}

export function TextInput({ style, ...rest }: TextInputProps) {
  return <RNTextInput {...rest} style={withFamily(style)} />
}

export default Text
