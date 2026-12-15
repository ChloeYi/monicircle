import React from 'react'
import {
  View,
  TouchableOpacity,
  StyleSheet,
} from 'react-native'
import { TextInput } from './AppText'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '../context/theme';

type Props = {
  value: string
  onChange: (value: string) => void
  min?: number
  max?: number
  step?: number
  placeholder?: string
}

export default function Stepper({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  placeholder,
}: Props) {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    wrap: {
      flexDirection: 'row',
      alignItems: 'stretch',
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
      overflow: 'hidden',
      minHeight: 48,
    },
    input: {
      flex: 1,
      minWidth: 0,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      color: colors.text,
      fontWeight: '500',
    },
    col: {
      width: 44,
      flexShrink: 0,
      borderLeftWidth: 1,
      borderLeftColor: colors.border,
    },
    btn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
    },
  })

  const clamp = (n: number) => Math.max(min, Math.min(max, n))
  const current = () => {
    const n = parseInt(value || '', 10)
    return isNaN(n) ? min : n
  }
  const dec = () => onChange(String(clamp(current() - step)))
  const inc = () => onChange(String(clamp(current() + step)))

  return (
    <View style={styles.wrap}>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={(v) => onChange(v.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        placeholder={placeholder}
        placeholderTextColor={colors.textLight}
      />
      <View style={styles.col}>
        <TouchableOpacity style={styles.btn} onPress={inc} hitSlop={{ top: 4, bottom: 2, left: 6, right: 6 }} activeOpacity={0.6}>
          <MaterialCommunityIcons name="chevron-up" size={20} color={colors.primary} />
        </TouchableOpacity>
        <View style={styles.divider} />
        <TouchableOpacity style={styles.btn} onPress={dec} hitSlop={{ top: 2, bottom: 4, left: 6, right: 6 }} activeOpacity={0.6}>
          <MaterialCommunityIcons name="chevron-down" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  )
}

