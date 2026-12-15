import React, { useMemo, useState } from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native'
import { Text } from './AppText'
import { t } from '@/i18n'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '../context/theme';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function formatDate(d: Date): string {
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}

function parseDate(value: string): Date | null {
  if (!value) return null
  const d = new Date(value)
  return isNaN(d.getTime()) ? null : d
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

type Props = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export default function DatePickerField({ value, onChange, placeholder }: Props) {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    trigger: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      paddingVertical: 13,
    },
    triggerText: { fontSize: 15, color: colors.text, fontWeight: '500' },
    placeholder: { color: colors.textLight, fontWeight: '400' },
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.35)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 24,
    },
    card: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 18,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 24,
      elevation: 8,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    navBtn: { padding: 4, borderRadius: 8 },
    headerTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
    weekRow: { flexDirection: 'row', marginBottom: 6 },
    weekday: {
      flex: 1,
      textAlign: 'center',
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    cell: {
      width: `${100 / 7}%`,
      aspectRatio: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 999,
    },
    cellSelected: { backgroundColor: colors.primary },
    cellToday: { borderWidth: 1.5, borderColor: colors.primaryLight },
    dayText: { fontSize: 15, color: colors.text },
    dayTextSelected: { color: colors.onPrimary, fontWeight: '700' },
    footer: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      marginTop: 12,
      gap: 8,
    },
    footerBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10 },
    clearText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
    closeText: { fontSize: 15, fontWeight: '700', color: colors.primary },
  })

  const [open, setOpen] = useState(false)
  const selected = useMemo(() => parseDate(value), [value])
  const [view, setView] = useState<Date>(() => selected ?? new Date())
  const today = new Date()

  const cells = useMemo(() => {
    const y = view.getFullYear()
    const m = view.getMonth()
    const firstWeekday = new Date(y, m, 1).getDay()
    const daysInMonth = new Date(y, m + 1, 0).getDate()
    const arr: (number | null)[] = []
    for (let i = 0; i < firstWeekday; i++) arr.push(null)
    for (let d = 1; d <= daysInMonth; d++) arr.push(d)
    while (arr.length % 7 !== 0) arr.push(null)
    return arr
  }, [view])

  const openPicker = () => {
    setView(selected ?? new Date())
    setOpen(true)
  }

  const pick = (day: number) => {
    const d = new Date(view.getFullYear(), view.getMonth(), day)
    onChange(formatDate(d))
    setOpen(false)
  }

  const shift = (delta: number) => {
    setView(new Date(view.getFullYear(), view.getMonth() + delta, 1))
  }

  return (
    <>
      <TouchableOpacity style={styles.trigger} onPress={openPicker} activeOpacity={0.7}>
        <Text style={[styles.triggerText, !value && styles.placeholder]}>
          {value || placeholder || 'Select date'}
        </Text>
        <MaterialCommunityIcons name="calendar-blank-outline" size={20} color={colors.primary} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <TouchableOpacity onPress={() => shift(-1)} style={styles.navBtn} hitSlop={8}>
                <MaterialCommunityIcons name="chevron-left" size={26} color={colors.text} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>
                {MONTHS[view.getMonth()]} {view.getFullYear()}
              </Text>
              <TouchableOpacity onPress={() => shift(1)} style={styles.navBtn} hitSlop={8}>
                <MaterialCommunityIcons name="chevron-right" size={26} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((w, i) => (
                <Text key={i} style={styles.weekday}>{w}</Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((day, i) => {
                if (day === null) return <View key={i} style={styles.cell} />
                const d = new Date(view.getFullYear(), view.getMonth(), day)
                const isSelected = selected != null && sameDay(d, selected)
                const isToday = sameDay(d, today)
                return (
                  <TouchableOpacity
                    key={i}
                    style={[styles.cell, isSelected && styles.cellSelected, !isSelected && isToday && styles.cellToday]}
                    onPress={() => pick(day)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>{day}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            <View style={styles.footer}>
              <TouchableOpacity
                onPress={() => { onChange(''); setOpen(false) }}
                style={styles.footerBtn}
              >
                <Text style={styles.clearText}>{t('common.clear')}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setOpen(false)} style={styles.footerBtn}>
                <Text style={styles.closeText}>{t('common.close')}</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  )
}

