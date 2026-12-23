import {
  StyleSheet,
  View,
  TouchableOpacity,
} from 'react-native'
import { Text } from './AppText';
import { useTheme } from '@/context/theme';
import { spacing, fontSize, radius, fontWeight } from '@/constants/theme';
import { t } from '@/i18n';
import CircleIcon, { isCircleIconName } from '@/components/CircleIcon';

type GroupCardProps = {
  group: {
    id: string;
    title: string;
    category: string;
    status: string;
    contributionAmount: number;
    totalMembers: number;
    cycle: string;
    orderLocked: boolean;
    emoji?: string;
    color?: string;
  };
  onPress: () => void;
  /** Real circles hold KRW amounts; the example cards pass their own symbol. */
  currencySymbol?: string;
};

const ACCENT_COLORS: Record<string, string> = {
  blue: '#378ADD',
  teal: '#00CEC9',
  green: '#2E7D32',
  orange: '#FF9800',
  amber: '#F5A623',
  coral: '#E17055',
  red: '#E53935',
  pink: '#EC4899',
  violet: '#7E57C2',
  slate: '#64748B',
}

const CATEGORY_EMOJI: Record<string, string> = {
  friends: '👥',
  family: '👪',
  church: '⛪',
  work: '💼',
  study: '📚',
  other: '✨',
};

export default function GroupCard({ group, onPress, currencySymbol = '\u20A9' }: GroupCardProps) {
  const { colors } = useTheme();
  const STATUS_COLOR: Record<string, string> = {
    forming: colors.warning,
    active: colors.success,
    complete: colors.textLight,
  };
  const styles = StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.md,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
      elevation: 2,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    emoji: { fontSize: 25 },
    emojiBadge: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    info: { flex: 1 },
    title: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text },
    meta: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
    statusBadge: {
      borderRadius: radius.full,
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
    },
    statusText: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
    footer: {
      marginTop: spacing.sm,
      paddingTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    footerText: { fontSize: fontSize.xs, color: colors.textSecondary },
  });

  const statusLabel = t(`group.${group.status}`);
  const amountStr = `${currencySymbol}${group.contributionAmount.toLocaleString()}`;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.row}>
        <View style={[styles.emojiBadge, { backgroundColor: (ACCENT_COLORS[group.color ?? ''] ?? colors.primary) + '26' }]}>
          {isCircleIconName(group.emoji) ? (
            <CircleIcon
              name={group.emoji}
              size={24}
              tint={ACCENT_COLORS[group.color ?? ''] ?? colors.primary}
            />
          ) : (
            <Text style={styles.emoji}>{group.emoji || CATEGORY_EMOJI[group.category] || '⭕'}</Text>
          )}
        </View>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{group.title}</Text>
          <Text style={styles.meta}>
            {amountStr}{t('group.contribution')} · {group.totalMembers}{t('group.members')}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLOR[group.status] + '22' }]}>
          <Text style={[styles.statusText, { color: STATUS_COLOR[group.status] }]}>
            {statusLabel}
          </Text>
        </View>
      </View>

      {group.status === 'active' && (
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {group.orderLocked ? t('group.orderLocked') : t('group.orderPending')}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

