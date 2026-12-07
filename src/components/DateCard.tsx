import { useLocale } from '@/context/LocaleContext';
import { t } from '@/i18n';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '@/components/AppIcon';
import { LinearGradient } from 'expo-linear-gradient';

import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';
import { DateEvent } from '@/types/domain';
import { useApp } from '@/context/AppContext';
import { useTheme } from '@/context/ThemeContext';
import { formatEventDate, getDaysUntil, pluralizeDays } from '@/utils/dates';
import { entityIcons } from '@/utils/entityIcons';

type DateCardProps = {
  event: DateEvent;
  highlighted?: boolean;
  reminderLabel?: string;
  onPress?: () => void;
};

export function DateCard({ event, highlighted = false, reminderLabel, onPress }: DateCardProps) {
  useLocale();
  const { categories } = useApp();
  const { theme } = useTheme();
  const days = getDaysUntil(event);
  const absoluteDays = Math.abs(days);
  const graphiteHighlighted = highlighted && theme === 'graphite';
  const highlightedTextColor = graphiteHighlighted ? colors.text : colors.onPrimary;
  const highlightedSecondaryColor = graphiteHighlighted ? colors.secondary : colors.onPrimary;
  const content = (
    <View style={styles.row}>
      <View style={[
        styles.icon,
        reminderLabel && !highlighted && styles.reminderEventIcon,
        highlighted && styles.highlightedIcon,
        graphiteHighlighted && styles.graphiteHighlightedIcon,
      ]}>
        <AppIcon name={entityIcons[event.icon]} size={21} color={highlighted ? highlightedTextColor : colors.primary} />
      </View>
      <View style={styles.main}>
        {highlighted ? <Text style={[styles.eyebrow, { color: highlightedSecondaryColor }]}>{t("Следующая дата")}</Text> : null}
        <Text style={[styles.title, highlighted && { color: highlightedTextColor }]} numberOfLines={2}>
          {event.title}
        </Text>
        <Text style={[styles.date, highlighted && { color: highlightedSecondaryColor }]}>{formatEventDate(event)}</Text>
        <Text style={[styles.date, highlighted && { color: highlightedSecondaryColor }]}>
          {t(categories.find((category) => category.value === event.category)?.label ?? '')}
        </Text>
        {reminderLabel ? (
          <View style={styles.reminderStatus}>
            <AppIcon
              name="notifications-outline"
              size={15}
              color={highlighted ? highlightedTextColor : colors.primary}
            />
            <Text style={[styles.reminderLabel, highlighted && { color: highlightedSecondaryColor }]}>
              {reminderLabel}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.counter}>
        <Text style={[styles.days, highlighted && { color: highlightedTextColor }]}>
          {days === 0 ? t("Сегодня") : absoluteDays}
        </Text>
        {days > 0 ? (
          <Text style={[styles.dayLabel, highlighted && { color: highlightedSecondaryColor }]}>{pluralizeDays(days)}</Text>
        ) : days < 0 ? (
          <Text style={[styles.dayLabel, highlighted && { color: highlightedSecondaryColor }]}>
            {pluralizeDays(absoluteDays)} {t("назад")}</Text>
        ) : null}
      </View>
    </View>
  );

  if (highlighted) {
    return (
      <Pressable accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} disabled={!onPress}>
        {({ pressed }) => (
          <LinearGradient
            colors={theme === 'graphite' ? [colors.soft, colors.surface] : [colors.primary, colors.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.highlightedCard, pressed && styles.pressed]}
          >
            {content}
            <View style={styles.glow} />
          </LinearGradient>
        )}
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.card,
        reminderLabel && styles.cardWithReminder,
        pressed && styles.pressed,
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = createThemedStyles({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  cardWithReminder: {
    backgroundColor: colors.softAccent,
  },
  highlightedCard: {
    borderRadius: radii.lg,
    padding: spacing.lg,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    zIndex: 1,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.softAccent,
  },
  reminderEventIcon: {
    backgroundColor: colors.surface,
  },
  highlightedIcon: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  graphiteHighlightedIcon: {
    backgroundColor: colors.softAccent,
  },
  main: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.78)',
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.cardTitle,
    color: colors.text,
  },
  date: {
    ...typography.caption,
    color: colors.muted,
  },
  reminderStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  reminderLabel: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '500',
  },
  counter: {
    alignItems: 'flex-end',
    minWidth: 52,
  },
  days: {
    ...typography.cardTitle,
    color: colors.text,
  },
  dayLabel: {
    ...typography.caption,
    color: colors.muted,
  },
  glow: {
    position: 'absolute',
    width: 116,
    height: 116,
    borderRadius: 58,
    right: -34,
    top: -46,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  pressed: {
    opacity: 0.84,
  },
});
