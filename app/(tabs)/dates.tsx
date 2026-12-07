import { useLocale } from '@/context/LocaleContext';
import { t, isEnglish } from '@/i18n';
import { AppIcon } from '@/components/AppIcon';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DateCategoryPicker } from '@/components/DateCategoryPicker';
import { AppButton } from '@/components/AppButton';
import { AppScreen } from '@/components/AppScreen';
import { DateCard } from '@/components/DateCard';
import { useApp } from '@/context/AppContext';
import { useReminders } from '@/context/ReminderContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { getPlannedReminderLabel } from '@/services/reminders';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';
import { DateCategory } from '@/types/domain';
import { getUpcomingEvents, sortByNextOccurrence } from '@/utils/dates';

export default function DatesScreen() {
  useLocale();
  const { events, categories } = useApp();
  const { plannedReminders } = useReminders();
  const { isDesktop } = useResponsiveLayout();
  const [category, setCategory] = useState<DateCategory | 'all'>('all');
  useEffect(() => {
    if (category !== 'all' && !categories.some((item) => item.value === category)) setCategory('all');
  }, [categories, category]);
  const filteredEvents = category === 'all' ? events : events.filter((event) => event.category === category);
  const upcoming = getUpcomingEvents(filteredEvents);
  const upcomingIds = new Set(upcoming.map((event) => event.id));
  const past = sortByNextOccurrence(filteredEvents.filter((event) => !upcomingIds.has(event.id)));

  return (
    <AppScreen wide>
      <View style={styles.header}>
        <View style={styles.headingCopy}>
          <Text style={styles.title}>{t("Наши даты")}</Text>
          <Text style={styles.subtitle}>{events.length ? isEnglish() ? `${events.length} in your calendar` : `${events.length} в вашем календаре` : t("Ваш общий календарь")}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Добавить дату")}
          onPress={() => router.push({ pathname: '/date-form', params: { category } })}
          style={styles.addButton}
        >
          <AppIcon name="add" size={26} color={colors.onPrimary} />
        </Pressable>
      </View>

      <View style={styles.filters}>
        <DateCategoryPicker value={category} onChange={setCategory} includeAll editable />
      </View>

      {filteredEvents.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <AppIcon name="calendar-outline" size={34} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>{category === 'all' ? t("Здесь появятся ваши даты") : t("В этой категории пока нет дат")}</Text>
          <Text style={styles.emptyText}>{t("Добавьте годовщину, дни рождения и будущие совместные планы.")}</Text>
          <AppButton label={t("Добавить дату")} onPress={() => router.push({ pathname: '/date-form', params: { category } })} />
        </View>
      ) : (
        <>
          {upcoming.length ? <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("Ближайшие")}</Text>
            <View style={[styles.list, isDesktop && styles.desktopList]}>
              {upcoming.map((event) => (
                <View key={event.id} style={isDesktop && styles.desktopListItem}>
                <DateCard
                  event={event}
                  reminderLabel={getPlannedReminderLabel(plannedReminders, event.id)}
                  onPress={() => router.push({ pathname: '/date', params: { id: event.id } })}
                />
                </View>
              ))}
            </View>
          </View> : null}
          {past.length ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("Прошедшие")}</Text>
              <View style={[styles.list, isDesktop && styles.desktopList]}>
                {past.map((event) => (
                  <View key={event.id} style={isDesktop && styles.desktopListItem}>
                  <DateCard
                    event={event}
                    reminderLabel={getPlannedReminderLabel(plannedReminders, event.id)}
                    onPress={() => router.push({ pathname: '/date', params: { id: event.id } })}
                  />
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </>
      )}
    </AppScreen>
  );
}

const styles = createThemedStyles({
  filters: {
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  filter: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.softAccent,
  },
  filterSelected: { backgroundColor: colors.primary },
  filterText: { ...typography.label, color: colors.primary },
  filterTextSelected: { color: colors.onPrimary },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xxxl,
  },
  headingCopy: {
    gap: spacing.xs,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  section: {
    gap: spacing.md,
    marginBottom: spacing.xxxl,
  },
  sectionTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },
  list: {
    gap: spacing.md,
  },
  desktopList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  desktopListItem: {
    flexBasis: '48%',
    flexGrow: 1,
    maxWidth: '49%',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.huge,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.softAccent,
  },
  emptyTitle: {
    ...typography.sectionTitle,
    color: colors.text,
    textAlign: 'center',
  },
  emptyText: {
    ...typography.body,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 320,
  },
});
