import { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  FlatList,
  ScrollView,
  TouchableOpacity,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Text } from '../../components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ExpoCalendar from 'expo-calendar';
import { useAuth } from '@/context/auth';
import { getUserGroups } from '@/firebase/groups';
import { calcPaymentDates } from '@/firebase/calculations';
import { useTheme } from '@/context/theme';
import { spacing, fontSize, radius, fontWeight } from '@/constants/theme';
import { t } from '@/i18n';
import BrandHeader from '@/components/BrandHeader';
import { notify } from '@/lib/confirm'
import { FEATURES } from '../../constants/features';
import EmptyState, { ILLUSTRATIONS } from '@/components/EmptyState'
import { SAMPLE_EVENTS } from '@/constants/sampleCircles'
import { isKorean } from '@/i18n'

type CalendarEvent = {
  id: string;
  date: Date;
  label: string;
  type: 'payment' | 'receive' | 'vote';
  groupTitle: string;
};

export default function CalendarScreen() {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
      paddingBottom: spacing.md,
    },
    title: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text },
    addBtn: { fontSize: fontSize.sm, color: colors.primary, fontWeight: fontWeight.semibold },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
    emptyText: { fontSize: fontSize.md, color: colors.textSecondary, textAlign: 'center' },
    list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.sm },
    eventRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.md,
      gap: spacing.md,
    },
    dot: { width: 10, height: 10, borderRadius: 5 },
    eventInfo: { flex: 1 },
    eventLabel: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.text },
    eventGroup: { fontSize: fontSize.lg, color: colors.textSecondary, marginTop: 4 },
    eventDate: { fontSize: fontSize.lg, color: colors.textSecondary },
    sampleHeader: { paddingHorizontal: spacing.lg, marginTop: spacing.lg, marginBottom: spacing.sm },
    sampleLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.textSecondary },
    sampleNote: { fontSize: 14, lineHeight: 17, color: colors.textLight, marginTop: 2 },
  });

  const { state } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  const user = (state.status === 'authenticated' || state.status === 'guest') ? state.user : null;

  useEffect(() => {
    if (!user) return;
    getUserGroups(user.uid).then((groups) => {
      const allEvents: CalendarEvent[] = [];
      for (const g of groups as any[]) {
        if (!g.startDate || !g.totalMembers) continue;
        const start = g.startDate?.toDate?.() ?? new Date(g.startDate);
        const dates = calcPaymentDates(start, g.totalMembers, g.cycle, g.paymentDay);
        dates.forEach((date, i) => {
          allEvents.push({
            id: `${g.id}-${i}`,
            date,
            label: t('calendar.paymentDue'),
            type: 'payment',
            groupTitle: g.title,
          });
        });
      }
      allEvents.sort((a, b) => a.date.getTime() - b.date.getTime());
      setEvents(allEvents);
    });
  }, [user?.uid]);

  async function addAllToCalendar() {
    const { status } = await ExpoCalendar.requestCalendarPermissionsAsync();
    if (status !== 'granted') {
      notify(t('common.error'), t('calendar.permissionDenied'));
      return;
    }
    notify(t('common.done'), t('calendar.addAllResult', { n: events.length }));
  }

  const formatDate = (d: Date) =>
    d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

  const typeColor = {
    payment: colors.accent,
    receive: colors.success,
    vote: colors.warning,
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <BrandHeader right={FEATURES.calendarExport ? (
        <TouchableOpacity onPress={addAllToCalendar}>
          <Text style={styles.addBtn}>{t('calendar.addShort')}</Text>
        </TouchableOpacity>
      ) : undefined} />

      {events.length === 0 ? (
        <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
          <EmptyState
            illustration={ILLUSTRATIONS.emptyCalendar}
            title={t('calendar.emptyJoinFirst')}
            body={t('calendar.emptyBody')}
          />
          {/* Example rows, so the screen shows what it will look like in use. */}
          <View style={styles.sampleHeader}>
            <Text style={styles.sampleLabel}>{t('home.sampleTitle')}</Text>
            <Text style={styles.sampleNote}>{t('home.sampleNote')}</Text>
          </View>
          <View style={styles.list}>
            {SAMPLE_EVENTS.map((row) => (
              <View key={row.id} style={styles.eventRow}>
                <View style={[styles.dot, { backgroundColor: typeColor[row.tone] }]} />
                <View style={styles.eventInfo}>
                  <Text style={styles.eventLabel}>{isKorean() ? row.title : row.titleEn}</Text>
                  <Text style={styles.eventGroup}>{isKorean() ? row.sub : row.subEn}</Text>
                </View>
                <Text style={styles.eventDate}>{isKorean() ? row.meta : row.metaEn}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.eventRow}>
              <View style={[styles.dot, { backgroundColor: typeColor[item.type] }]} />
              <View style={styles.eventInfo}>
                <Text style={styles.eventLabel}>{item.label}</Text>
                <Text style={styles.eventGroup}>{item.groupTitle}</Text>
              </View>
              <Text style={styles.eventDate}>{formatDate(item.date)}</Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

