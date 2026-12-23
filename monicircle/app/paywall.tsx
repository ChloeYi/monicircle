import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../components/AppText';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/context/theme';
import { useSubscription } from '@/context/subscription';
import { spacing, fontSize, radius, fontWeight } from '@/constants/theme';
import { t } from '@/i18n';
import { notify } from '@/lib/confirm';
import type { IapOffering } from '@/lib/iap';
import FloatingMascot from '@/components/FloatingMascot';

export default function PaywallScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { offering, refreshOffering, purchase, restore, iapAvailable } = useSubscription();
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);

  useEffect(() => {
    refreshOffering().finally(() => setLoading(false));
  }, []);

  async function handlePurchase(pkg: IapOffering['packages'][number]) {
    setPurchasing(pkg.identifier);
    try {
      const ok = await purchase(pkg);
      if (ok) {
        notify(t('paywall.purchaseSuccessTitle'), t('paywall.purchaseSuccessBody'));
        router.back();
      }
    } catch {
      notify(t('paywall.purchaseFailedTitle'), t('paywall.purchaseFailedBody'));
    } finally {
      setPurchasing(null);
    }
  }

  async function handleRestore() {
    setLoading(true);
    try {
      const ok = await restore();
      if (ok) {
        notify(t('paywall.restoreSuccessTitle'), t('paywall.restoreSuccessBody'));
        router.back();
      } else {
        notify(t('paywall.restoreNoneTitle'), t('paywall.restoreNoneBody'));
      }
    } finally {
      setLoading(false);
    }
  }

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    topbar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    scroll: { padding: 20, gap: 16, paddingBottom: 40 },
    title: { fontSize: fontSize.xl, fontWeight: fontWeight.bold as any, color: colors.text, textAlign: 'center' },
    subtitle: { fontSize: fontSize.sm, color: colors.textSecondary, textAlign: 'center', marginTop: 6 },
    freeNote: {
      fontSize: fontSize.xs,
      color: colors.textLight,
      textAlign: 'center',
      marginTop: 10,
      paddingHorizontal: 12,
    },
    features: { gap: 10, marginTop: 20, marginBottom: 4 },
    featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    featureText: { fontSize: fontSize.md, color: colors.text },
    card: {
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: 16,
      backgroundColor: colors.surface,
    },
    cardTitle: { fontSize: fontSize.md, fontWeight: fontWeight.bold as any, color: colors.text },
    cardNote: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
    cardPrice: { fontSize: fontSize.lg, fontWeight: fontWeight.bold as any, color: colors.primary, marginTop: 8 },
    buyButton: {
      marginTop: 12,
      backgroundColor: colors.primary,
      borderRadius: radius.md,
      paddingVertical: 12,
      alignItems: 'center',
    },
    buyButtonText: { color: colors.onPrimary, fontSize: fontSize.md, fontWeight: fontWeight.bold as any },
    restoreButton: { marginTop: 8, alignItems: 'center', paddingVertical: 12 },
    restoreButtonText: { color: colors.textSecondary, fontSize: fontSize.sm },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    unavailableText: { fontSize: fontSize.sm, color: colors.textSecondary, textAlign: 'center', padding: 24 },
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <MaterialCommunityIcons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14, marginBottom: 4 }}>
            <FloatingMascot size={52} accessory="star" delay={0} />
            <FloatingMascot size={52} accessory="heart" flip delay={400} />
          </View>
          <Text style={styles.title}>{t('paywall.title')}</Text>
          <Text style={styles.subtitle}>{t('paywall.subtitle')}</Text>
          <Text style={styles.freeNote}>{t('paywall.freeNote')}</Text>

          <View style={styles.features}>
            <View style={styles.featureRow}>
              <MaterialCommunityIcons name="check-circle" size={18} color={colors.primary} />
              <Text style={styles.featureText}>{t('paywall.featureMultiGroup')}</Text>
            </View>
            <View style={styles.featureRow}>
              <MaterialCommunityIcons name="check-circle" size={18} color={colors.primary} />
              <Text style={styles.featureText}>{t('paywall.featureNoAds')}</Text>
            </View>
          </View>

          {!iapAvailable || !offering ? (
            <Text style={styles.unavailableText}>
              {!iapAvailable
                ? 'Coming soon.'
                : t('paywall.restoreNoneBody')}
            </Text>
          ) : (
            offering.packages.map((pkg) => {
              const isYearly = pkg.identifier.toLowerCase().includes('annual') || pkg.identifier.toLowerCase().includes('year');
              return (
                <View key={pkg.identifier} style={styles.card}>
                  <Text style={styles.cardTitle}>
                    {isYearly ? t('paywall.yearlyTitle') : t('paywall.lifetimeTitle')}
                  </Text>
                  <Text style={styles.cardNote}>
                    {isYearly ? t('paywall.yearlyNote') : t('paywall.lifetimeNote')}
                  </Text>
                  <Text style={styles.cardPrice}>{pkg.product.priceString}</Text>
                  <TouchableOpacity
                    style={styles.buyButton}
                    disabled={purchasing !== null}
                    onPress={() => handlePurchase(pkg)}
                  >
                    {purchasing === pkg.identifier ? (
                      <ActivityIndicator color={colors.onPrimary} />
                    ) : (
                      <Text style={styles.buyButtonText}>{t('paywall.purchaseButton')}</Text>
                    )}
                  </TouchableOpacity>
                </View>
              );
            })
          )}

          <TouchableOpacity style={styles.restoreButton} onPress={handleRestore}>
            <Text style={styles.restoreButtonText}>{t('paywall.restoreButton')}</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
