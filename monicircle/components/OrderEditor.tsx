import { useEffect, useMemo, useState } from 'react'
import {
  Modal,
  View,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
} from 'react-native'
import { Text, TextInput } from './AppText'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { colors } from '@/constants/colors'
import { spacing, fontSize, radius, fontWeight } from '@/constants/theme'
import { t } from '@/i18n'
import { notify } from '@/lib/confirm'

export type OrderMember = {
  id: string
  name: string
  turnNumber?: number | null
  requestedTurn?: number | null
}

type Props = {
  visible: boolean
  members: OrderMember[]
  saving?: boolean
  onClose: () => void
  onSave: (assignments: { memberId: string; turnNumber: number }[]) => void
}

type Mode = 'number' | 'reorder'

/**
 * Organizer-only editor for the payout order.
 *  - "번호 입력": type a number next to each member (fast when the order was
 *    already decided offline).
 *  - "순서 바꾸기": move members up/down in a list.
 * Both edit the same order and switching tabs keeps it in sync.
 */
export default function OrderEditor({ visible, members, saving, onClose, onSave }: Props) {
  const [mode, setMode] = useState<Mode>('number')
  const [order, setOrder] = useState<string[]>([])
  const [nums, setNums] = useState<Record<string, string>>({})

  const byId = useMemo(() => Object.fromEntries(members.map((m) => [m.id, m])), [members])

  useEffect(() => {
    if (!visible) return
    const sorted = [...members].sort(
      (a, b) => (a.turnNumber ?? a.requestedTurn ?? 999) - (b.turnNumber ?? b.requestedTurn ?? 999)
    )
    setOrder(sorted.map((m) => m.id))
    setNums(Object.fromEntries(members.map((m) => [m.id, m.turnNumber != null ? String(m.turnNumber) : ''])))
    setMode('number')
  }, [visible, members])

  const total = members.length

  // Validation for number mode
  const parsed = order.map((id) => ({ id, n: parseInt(nums[id] ?? '', 10) }))
  const counts: Record<number, number> = {}
  parsed.forEach(({ n }) => { if (!Number.isNaN(n)) counts[n] = (counts[n] ?? 0) + 1 })
  const isBad = (n: number) => Number.isNaN(n) || n < 1 || n > total || counts[n] > 1
  const numbersValid = parsed.every(({ n }) => !isBad(n))

  function switchMode(next: Mode) {
    if (next === mode) return
    if (next === 'reorder') {
      if (numbersValid) {
        setOrder([...parsed].sort((a, b) => a.n - b.n).map((p) => p.id))
      }
    } else {
      setNums(Object.fromEntries(order.map((id, i) => [id, String(i + 1)])))
    }
    setMode(next)
  }

  function move(index: number, dir: -1 | 1) {
    const to = index + dir
    if (to < 0 || to >= order.length) return
    const next = [...order]
    ;[next[index], next[to]] = [next[to], next[index]]
    setOrder(next)
  }

  function handleSave() {
    let assignments: { memberId: string; turnNumber: number }[]
    if (mode === 'number') {
      if (!numbersValid) {
        notify(t('group.turnCheckTitle'), t('group.turnCheckBody', { total }))
        return
      }
      assignments = parsed.map(({ id, n }) => ({ memberId: id, turnNumber: n }))
    } else {
      assignments = order.map((id, i) => ({ memberId: id, turnNumber: i + 1 }))
    }
    onSave(assignments)
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} accessibilityLabel="닫기">
            <MaterialCommunityIcons name="close" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
          <Text style={styles.title}>순번 직접 정하기</Text>
          <View style={{ width: 22 }} />
        </View>

        <View style={styles.tabs}>
          {([['number', '번호 입력'], ['reorder', '순서 바꾸기']] as [Mode, string][]).map(([m, label]) => (
            <TouchableOpacity
              key={m}
              style={[styles.tab, mode === m && styles.tabActive]}
              onPress={() => switchMode(m)}
            >
              <Text style={[styles.tabText, mode === m && styles.tabTextActive]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.hint}>
          {mode === 'number'
            ? `오프라인에서 정한 순번을 멤버별로 입력하세요. 1부터 ${total}까지 겹치지 않아야 해요.`
            : '화살표로 멤버를 위아래로 옮기세요. 맨 위가 1번 순번이에요.'}
        </Text>

        <ScrollView contentContainerStyle={styles.list}>
          {order.map((id, i) => {
            const m = byId[id]
            if (!m) return null
            const n = parseInt(nums[id] ?? '', 10)
            const bad = mode === 'number' && nums[id] !== '' && isBad(n)
            return (
              <View key={id} style={styles.row}>
                {mode === 'number' ? (
                  <TextInput
                    style={[styles.numInput, bad && styles.numInputBad]}
                    value={nums[id] ?? ''}
                    onChangeText={(v) => setNums((prev) => ({ ...prev, [id]: v.replace(/[^0-9]/g, '') }))}
                    keyboardType="number-pad"
                    maxLength={2}
                    placeholder="-"
                    placeholderTextColor={colors.textLight}
                    accessibilityLabel={`${m.name} 순번`}
                  />
                ) : (
                  <View style={styles.rank}><Text style={styles.rankText}>{i + 1}</Text></View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{m.name}</Text>
                  {m.requestedTurn != null && (
                    <Text style={styles.meta}>희망 순번 {m.requestedTurn}</Text>
                  )}
                </View>
                {mode === 'reorder' && (
                  <View style={styles.arrows}>
                    <TouchableOpacity
                      style={[styles.arrowBtn, i === 0 && styles.arrowOff]}
                      onPress={() => move(i, -1)}
                      accessibilityLabel={`${m.name} 위로`}
                    >
                      <MaterialCommunityIcons name="chevron-up" size={20} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.arrowBtn, i === order.length - 1 && styles.arrowOff]}
                      onPress={() => move(i, 1)}
                      accessibilityLabel={`${m.name} 아래로`}
                    >
                      <MaterialCommunityIcons name="chevron-down" size={20} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )
          })}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveBtnText}>{saving ? '저장 중…' : '순번 저장'}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text },
  tabs: {
    flexDirection: 'row', margin: spacing.lg, marginBottom: spacing.sm,
    backgroundColor: colors.grayBg, borderRadius: radius.md, padding: 3,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.sm },
  tabActive: { backgroundColor: colors.surface },
  tabText: { fontSize: fontSize.md, color: colors.textSecondary, fontWeight: fontWeight.semibold },
  tabTextActive: { color: colors.primary },
  hint: { fontSize: fontSize.sm, color: colors.textSecondary, marginHorizontal: spacing.lg, marginBottom: spacing.sm },
  list: { padding: spacing.lg, paddingTop: spacing.xs, gap: spacing.sm },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.borderLight,
  },
  numInput: {
    width: 48, height: 40, textAlign: 'center', fontSize: fontSize.lg, fontWeight: fontWeight.bold,
    color: colors.primary, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  numInputBad: { borderColor: colors.danger, color: colors.danger },
  rank: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryBg,
    alignItems: 'center', justifyContent: 'center',
  },
  rankText: { fontSize: fontSize.md, fontWeight: fontWeight.bold, color: colors.primary },
  name: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text },
  meta: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  arrows: { flexDirection: 'row', gap: spacing.xs },
  arrowBtn: {
    width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.primaryBg,
    alignItems: 'center', justifyContent: 'center',
  },
  arrowOff: { opacity: 0.3 },
  footer: { padding: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  saveBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center' },
  saveBtnText: { fontSize: fontSize.md, color: colors.onPrimary, fontWeight: fontWeight.semibold },
})
