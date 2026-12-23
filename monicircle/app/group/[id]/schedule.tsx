import React from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../../components/AppText'
import { useRouter } from 'expo-router'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '../../../context/theme';
import { t } from '@/i18n'

type ScheduleItem = {
  round: number
  name: string
  date: string
  status: 'done' | 'active' | 'upcoming'
  amount: number
}

// Intentionally empty: these rows used to be invented members, dates and
// amounts that every circle displayed as if they were its own schedule.
const SCHEDULE: ScheduleItem[] = []

export default function ScheduleScreen() {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingTop: 96, gap: 10 },
    emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
    emptyBody: { fontSize: 15, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
    container: { flex: 1, backgroundColor: colors.background },
    topbar: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    topbarCenter: { flex: 1, alignItems: 'center' },
    topbarTitle: { fontSize: 17, fontWeight: '500', color: colors.text },
    topbarSub: { fontSize: 14, color: colors.textSecondary, marginTop: 1 },
    scroll: { padding: 16, gap: 12, paddingBottom: 32 },
    summaryRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 4,
    },
    summaryCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 10,
      padding: 12,
      borderWidth: 0.5,
      borderColor: colors.border,
    },
    summaryLabel: { fontSize: 14, color: colors.textSecondary, marginBottom: 4 },
    summaryValue: { fontSize: 17, fontWeight: '500', color: colors.text },
    sectionLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.textSecondary,
      letterSpacing: 0.5,
      marginBottom: 4,
    },
    scheduleCard: {
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 12,
    },
    scheduleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 10,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.borderLight,
    },
    scheduleRowActive: {
      backgroundColor: colors.primaryBg,
      marginHorizontal: -12,
      paddingHorizontal: 12,
      borderRadius: 8,
    },
    roundBadge: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.grayBg,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    roundBadgeDone: { backgroundColor: colors.infoBg },
    roundBadgeActive: { backgroundColor: colors.primary },
    roundBadgeText: { fontSize: 14, fontWeight: '500', color: colors.textSecondary },
    scheduleInfo: { flex: 1 },
    scheduleName: { fontSize: 16, color: colors.text },
    scheduleDate: { fontSize: 14, color: colors.textSecondary, marginTop: 1 },
    activeTag: { color: colors.primary, fontSize: 14 },
    scheduleAmount: { fontSize: 15, color: colors.textSecondary, flexShrink: 0 },
    badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 20 },
    badgeSuccess: { backgroundColor: colors.successBg },
    badgeInfo: { backgroundColor: colors.infoBg },
    badgeGray: { backgroundColor: colors.grayBg },
    badgeText: { fontSize: 14, fontWeight: '500' },
    calendarBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 14,
      marginTop: 4,
    },
    calendarBtnText: { fontSize: 17, color: colors.text },
  })

  const router = useRouter()
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.topbar}>
        <TouchableOpacity hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}><MaterialCommunityIcons name="arrow-left" size={20} color={colors.textSecondary} /></TouchableOpacity>
        <View style={styles.topbarCenter}>
          <Text style={styles.topbarTitle}>{t('calendar.title')}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.emptyWrap}>
          <MaterialCommunityIcons name="calendar-blank-outline" size={40} color={colors.textLight} />
          <Text style={styles.emptyTitle}>{t('calendar.emptyTitle')}</Text>
          <Text style={styles.emptyBody}>{t('calendar.emptyBody')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

