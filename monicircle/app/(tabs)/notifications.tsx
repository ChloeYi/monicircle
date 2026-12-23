import React from 'react'
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '../../context/theme';
import BrandHeader from '@/components/BrandHeader'
import { t } from '@/i18n'
import EmptyState, { ILLUSTRATIONS } from '@/components/EmptyState'
import { SAMPLE_NOTIFICATIONS } from '@/constants/sampleCircles'
import { isKorean } from '@/i18n'

type NotifItem = {
  id: string
  type: string
  title: string
  body: string
  time: string
  dot: string
  unread: boolean
}

// Intentionally empty: this feed is not wired to a data source yet, and the
// previous placeholder rows invented member names, rounds and amounts that
// every user would have seen as if they were their own.
const NOTIFICATIONS: NotifItem[] = []

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingTop: 48, gap: 10 },
    sampleHeader: { paddingHorizontal: 16, marginTop: 20, marginBottom: 8 },
    sampleLabel: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
    sampleNote: { fontSize: 14, lineHeight: 17, color: colors.textLight, marginTop: 2 },
    emptyTitle: { fontSize: 19, fontWeight: '700', color: colors.text },
    emptyBody: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 32 },
    container: { flex: 1, backgroundColor: colors.background },
    topbar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    topbarTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
    markRead: { fontSize: 16, color: colors.primary },
    scroll: { padding: 16, gap: 12, paddingBottom: 32 },
    endAlert: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: colors.primaryBg,
      borderWidth: 1,
      borderColor: colors.primaryLighter,
      borderRadius: 12,
      padding: 14,
    },
    endAlertInfo: { flex: 1 },
    endAlertTitle: { fontSize: 16, fontWeight: '500', color: colors.successText },
    endAlertBody: { fontSize: 15, color: colors.primary, marginTop: 2 },
    sectionLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.textSecondary,
      letterSpacing: 0.5,
      marginBottom: 2,
    },
    notifCard: {
      backgroundColor: colors.surface,
      borderWidth: 0.5,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
    },
    notifRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      paddingVertical: 12,
      borderBottomWidth: 0.5,
      borderBottomColor: colors.borderLight,
    },
    notifUnread: {
      backgroundColor: colors.background,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginTop: 5,
      flexShrink: 0,
    },
    notifInfo: { flex: 1 },
    notifTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
    notifBody: { fontSize: 16, color: colors.textSecondary, marginTop: 2 },
    notifTime: { fontSize: 14, fontWeight: '600', color: colors.textLight, flexShrink: 0 },
    unreadDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.primary,
      marginTop: 6,
      flexShrink: 0,
    },
  })

  const todayNotifs = NOTIFICATIONS.filter((n) => ['Just now', '2h ago', '5h ago'].includes(n.time))
  const yesterdayNotifs = NOTIFICATIONS.filter((n) => n.time.startsWith('Jun 3'))
  const olderNotifs = NOTIFICATIONS.filter((n) => n.time.startsWith('Jun 2'))
  const isEmpty = NOTIFICATIONS.length === 0

  const section = (label: string, items: NotifItem[]) =>
    items.length === 0 ? null : (
      <>
        <Text style={styles.sectionLabel}>{label}</Text>
        <View style={styles.notifCard}>
          {items.map((n, i) => (
            <View
              key={n.id}
              style={[
                styles.notifRow,
                i === items.length - 1 && { borderBottomWidth: 0 },
                n.unread && styles.notifUnread,
              ]}
            >
              <View style={[styles.dot, { backgroundColor: n.dot }]} />
              <View style={styles.notifInfo}>
                <Text style={styles.notifTitle}>{n.title}</Text>
                <Text style={styles.notifBody}>{n.body}</Text>
              </View>
              <Text style={styles.notifTime}>{n.time}</Text>
              {n.unread && <View style={styles.unreadDot} />}
            </View>
          ))}
        </View>
      </>
    )

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <BrandHeader right={
        isEmpty ? undefined : (
          <TouchableOpacity>
            <Text style={styles.markRead}>{t('notifications.markAllRead')}</Text>
          </TouchableOpacity>
        )
      } />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {isEmpty ? (
          <>
            <View style={styles.emptyWrap}>
              <EmptyState
                illustration={ILLUSTRATIONS.emptyNotice}
                title={t('notifications.empty')}
                body={t('notifications.emptyBodyCute')}
              />
            </View>
            {/* Example alerts, labelled as such, so an empty feed still shows
                what the app will tell you once a circle is running. */}
            <View style={styles.sampleHeader}>
              <Text style={styles.sampleLabel}>{t('home.sampleTitle')}</Text>
              <Text style={styles.sampleNote}>{t('home.sampleNote')}</Text>
            </View>
            <View style={styles.notifCard}>
              {SAMPLE_NOTIFICATIONS.map((row, i) => (
                <View
                  key={row.id}
                  style={[
                    styles.notifRow,
                    i === SAMPLE_NOTIFICATIONS.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: row.tone === 'receive' ? colors.success : colors.accent },
                    ]}
                  />
                  <View style={styles.notifInfo}>
                    <Text style={styles.notifTitle}>{isKorean() ? row.title : row.titleEn}</Text>
                    <Text style={styles.notifBody}>{isKorean() ? row.sub : row.subEn}</Text>
                  </View>
                  <Text style={styles.notifTime}>{isKorean() ? row.meta : row.metaEn}</Text>
                </View>
              ))}
            </View>
          </>
        ) : (
          <>
            {section(t('notifications.today'), todayNotifs)}
            {section(t('notifications.yesterday'), yesterdayNotifs)}
            {section(t('notifications.earlier'), olderNotifs)}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

