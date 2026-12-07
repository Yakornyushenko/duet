import { useLocale } from '@/context/LocaleContext';
import { t } from '@/i18n';
import { AppIcon } from '@/components/AppIcon';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';

import { AppScreen } from '@/components/AppScreen';
import { AppButton } from '@/components/AppButton';
import { BackButton } from '@/components/BackButton';
import { SegmentedControl } from '@/components/SegmentedControl';
import { StatisticsRing } from '@/components/StatisticsRing';
import { useApp } from '@/context/AppContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { supabase } from '@/lib/supabase';
import { loadStatistics, StatisticsData } from '@/services/statistics';
import { HistoryPeriod, summarizeStatistics } from '@/utils/statistics';
import { formatRelationshipDate, getRelationshipDuration } from '@/utils/dates';
import { getWishlists } from '@/utils/wishlists';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';

export default function StatisticsScreen() {
  useLocale();
  const { user, couple, categories } = useApp();
  const { theme } = useTheme();
  const { isDesktop } = useResponsiveLayout();
  const [data, setData] = useState<StatisticsData | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [period, setPeriod] = useState<HistoryPeriod>('all');

  useFocusEffect(useCallback(() => {
    if (!couple || !supabase) { setLoading(false); setError(true); return; }
    let active = true;
    let request: AbortController | undefined;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    setData(null); setLoading(true); setError(false);
    const load = async () => {
      request?.abort();
      const controller = new AbortController(); request = controller;
      try {
        const result = await loadStatistics(couple.id, controller.signal);
        if (active && !controller.signal.aborted) { setData(result); setError(false); }
      } catch { if (active && !controller.signal.aborted) setError(true); }
      finally { if (active && !controller.signal.aborted) setLoading(false); }
    };
    void load();
    const channel = supabase.channel(`statistics:${couple.id}`);
    for (const table of ['wishes', 'date_events', 'date_completions']) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        clearTimeout(debounce); debounce = setTimeout(() => void load(), 350);
      });
    }
    channel.subscribe((status) => { if (status === 'SUBSCRIBED') void load(); });
    const foreground = AppState.addEventListener('change', (state) => { if (state === 'active') void load(); });
    return () => { active = false; request?.abort(); clearTimeout(debounce); foreground.remove(); void supabase?.removeChannel(channel); };
  }, [couple?.id, user?.id, revision]));

  const stats = useMemo(() => data ? summarizeStatistics(data, period) : null, [data, period]);
  const categoryMetrics = categories.map((category, index) => ({
    id: category.value, label: t(category.label), count: stats?.categoryCounts[category.value] ?? 0,
    color: ({ dates: colors.primary, travel: colors.secondary, important: '#C48B67', other: '#B99AAC' } as Record<string, string>)[category.value]
      ?? [colors.primary, colors.secondary, '#C48B67', '#B99AAC', '#A67683', '#9A9C72'][index % 6],
  }));
  const ringSegments = [
    ...categoryMetrics,
    { id: 'fulfilled-wishes', label: t("Исполненные желания"), count: stats?.wishes ?? 0, color: '#E8B7A5' },
  ];
  const relationshipDuration = couple?.relationshipStartedAt
    ? getRelationshipDuration(couple.relationshipStartedAt)
    : null;
  const wishlists = getWishlists(user, couple);
  const heroTextColor = theme === 'graphite' ? colors.text : colors.onPrimary;
  const heroSecondaryColor = theme === 'graphite' ? colors.secondary : colors.onPrimary;

  return <AppScreen wide contentContainerStyle={styles.screen}>
    <View style={styles.header}>
      <BackButton onPress={() => router.canGoBack() ? router.back() : router.replace('/more')} />
      <Text style={styles.title}>{t("Наша история")}</Text>
    </View>
    {couple?.relationshipStartedAt && relationshipDuration && <LinearGradient colors={theme === 'graphite' ? [colors.soft, colors.surface] : [colors.primary, colors.secondary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <Text style={[styles.heroCaption, { color: heroSecondaryColor }]}>{t("Вместе")}</Text>
      <Text style={[styles.heroNumber, { color: heroTextColor }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {relationshipDuration.valueLabel} <Text style={styles.heroUnit}>{relationshipDuration.unitLabel}</Text>
      </Text>
      {relationshipDuration.detailLabel ? <Text style={[styles.heroDetail, { color: heroSecondaryColor }]}>{relationshipDuration.detailLabel}</Text> : null}
      {couple && <Text style={[styles.heroCaption, { color: heroSecondaryColor }]}>{"" + t("С") + " "}{formatRelationshipDate(couple.relationshipStartedAt)}</Text>}
    </LinearGradient>}
    <SegmentedControl value={period} onChange={setPeriod} options={[
      { value: 'month', label: t("Месяц") }, { value: 'year', label: t("Год") }, { value: 'all', label: t("Всё время") },
    ]} />
    {loading && <ActivityIndicator color={colors.primary} accessibilityLabel={t("Загружаем историю")} />}
    {error && <View style={styles.card}><Text style={styles.copy}>{t("Не удалось обновить историю. Проверьте подключение и настройку базы.")}{data ? t(" Ниже — последние загруженные данные.") : ''}</Text><AppButton label={t("Повторить")} variant="ghost" onPress={() => setRevision((value) => value + 1)} /></View>}
    {stats && <>
      <View style={styles.grid}>
        {[
          ...categoryMetrics,
          { id: 'fulfilled-wishes', label: t("Исполненные желания"), count: stats.wishes, color: '#E8B7A5' },
        ].map((item) => <View key={item.id} style={[styles.metric, isDesktop && styles.desktopMetric]}>
          <AppIcon name={item.id === 'fulfilled-wishes' ? 'sparkles-outline' : item.id === 'dates' ? 'heart-outline' : item.id === 'travel' ? 'airplane-outline' : 'calendar-outline'} size={23} color={item.color} />
          <Text style={styles.metricNumber}>{item.count}</Text><Text style={styles.caption}>{item.label}</Text>
        </View>)}
      </View>
      <View style={[styles.summaryGrid, isDesktop && styles.desktopSummaryGrid]}>
      <View style={[styles.card, styles.summaryCard]}>
        <Text style={styles.sectionTitle}>{couple?.partnerName ? t("Наши желания сбылись") : t("Желания сбылись")}</Text>
        {wishlists.map((list) => <View key={list.value} style={styles.row}>
          <Text style={styles.copy}>{list.label}</Text><Text style={styles.count}>{stats.wishLists[list.value]}</Text>
        </View>)}
        {stats.undated > 0 && <Text style={styles.caption}>{"" + t("Без известной даты выполнения:") + " "}{stats.undated}{t(". Они учтены только в «Всё время».")}</Text>}
      </View>
      <View style={styles.summaryCard}><StatisticsRing key={`${couple?.id}:${period}:${categories.map((category) => category.value).join(',')}`} segments={ringSegments} /></View>
      </View>
    </>}
  </AppScreen>;
}

const styles = createThemedStyles({
  screen: { gap: spacing.xl }, header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { ...typography.sectionTitle, color: colors.text, flex: 1 },
  hero: { borderRadius: radii.xl, padding: spacing.xxl, gap: spacing.sm },
  heroCaption: { ...typography.label, color: colors.onPrimary }, heroNumber: { fontSize: 42, fontWeight: '700', color: colors.onPrimary },
  heroDetail: { ...typography.label, color: 'rgba(255, 255, 255, 0.82)' },
  heroUnit: { fontSize: 18, fontWeight: '500' }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  metric: { flexGrow: 1, flexBasis: '45%', backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.sm },
  desktopMetric: { flexBasis: '22%', maxWidth: '24%' },
  metricNumber: { fontSize: 30, fontWeight: '700', color: colors.text },
  card: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.lg, gap: spacing.md },
  summaryGrid: { gap: spacing.xl },
  desktopSummaryGrid: { flexDirection: 'row', alignItems: 'flex-start' },
  summaryCard: { flex: 1, minWidth: 0 },
  sectionTitle: { ...typography.sectionTitle, color: colors.text }, caption: { ...typography.caption, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md }, copy: { ...typography.body, color: colors.text, flexShrink: 1, flexGrow: 1 },
  count: { ...typography.cardTitle, color: colors.secondary },
});
