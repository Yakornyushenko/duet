import { AppIcon } from '@/components/AppIcon';
import { t, translatePair } from '@/i18n';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen } from '@/components/AppScreen';
import { NotesIcon } from '@/components/NotesIcon';
import { useLocale } from '@/context/LocaleContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useThemeImage } from '@/theme/images';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';

export default function MoreScreen() {
  useLocale();
  const wishesEnvelope = useThemeImage('wishesEnvelope');
  const { isDesktop } = useResponsiveLayout();

  return (
    <AppScreen wide>
      <View style={[styles.grid, isDesktop && styles.desktopGrid]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t("Открыть вопрос дня")} onPress={() => router.push('/daily-question')}
        style={({ pressed }) => [styles.card, isDesktop && styles.desktopCard, pressed && styles.pressed]}>
        <View style={styles.icon}><AppIcon name="chatbubbles-outline" size={24} color={colors.primary} /></View>
        <View style={styles.copy}><Text style={styles.label}>{t("Вопрос дня")}</Text><Text style={styles.description}>{t("Один вопрос — два взгляда")}</Text></View>
        <AppIcon name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Открыть даты")}
        onPress={() => router.push('/(tabs)/dates')}
        style={({ pressed }) => [styles.card, isDesktop && styles.desktopCard, pressed && styles.pressed]}
      >
        <View style={styles.icon}>
          <AppIcon name="calendar-outline" size={24} color={colors.primary} />
        </View>
        <View style={styles.copy}>
          <Text style={styles.label}>{t("Даты")}</Text>
          <Text style={styles.description}>{translatePair('Важные события и годовщины', 'Special days and anniversaries')}</Text>
        </View>
        <AppIcon name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Открыть напоминания")}
        onPress={() => router.push('/reminders')}
        style={({ pressed }) => [styles.card, isDesktop && styles.desktopCard, pressed && styles.pressed]}
      >
        <View style={styles.icon}>
          <AppIcon name="notifications-outline" size={24} color={colors.primary} />
        </View>
        <View style={styles.copy}>
          <Text style={styles.label}>{t("Напоминания")}</Text>
          <Text style={styles.description}>{translatePair('О наших предстоящих датах', 'Our upcoming special days')}</Text>
        </View>
        <AppIcon name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Открыть желания")}
        onPress={() => router.push('/wishlists')}
        style={({ pressed }) => [styles.card, isDesktop && styles.desktopCard, pressed && styles.pressed]}
      >
        <View style={[styles.envelopeFrame, isDesktop && styles.desktopEnvelopeFrame]}>
          <Image
            source={wishesEnvelope}
            style={[styles.envelope, isDesktop && styles.desktopEnvelope]}
            resizeMode="contain"
            accessible={false}
          />
        </View>
        <View style={styles.copy}>
          <Text style={styles.label}>{t("Желания")}</Text>
          <Text style={styles.description}>{t("Наши мечты и планы вместе")}</Text>
        </View>
        <AppIcon name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>
      <Pressable
        style={({ pressed }) => [styles.card, isDesktop && styles.desktopCard, pressed && styles.pressed]}
        accessible
        accessibilityRole="button"
        accessibilityLabel={t("Статистика")}
        onPress={() => router.push('/statistics')}
      >
        <View style={styles.icon}>
          <AppIcon name="stats-chart-outline" size={24} color={colors.primary} />
        </View>
        <View style={styles.copy}>
          <Text style={styles.label}>{t("Статистика")}</Text>
          <Text style={styles.description}>{translatePair('Наша история в цифрах', 'Our story in numbers')}</Text>
        </View>
        <AppIcon name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>
      <Pressable
        style={({ pressed }) => [styles.card, isDesktop && styles.desktopCard, pressed && styles.pressed]}
        accessible
        accessibilityRole="button"
        accessibilityLabel={t("Заметки")}
        onPress={() => router.push('/notes')}
      >
        <View style={styles.icon}>
          <NotesIcon />
        </View>
        <View style={styles.copy}>
          <Text style={styles.label}>{t("Заметки")}</Text>
          <Text style={styles.description}>{translatePair('Наши идеи и важные мелочи', 'Our ideas and little things that matter')}</Text>
        </View>
        <AppIcon name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Оформление")}
        onPress={() => router.push('/appearance')}
        style={({ pressed }) => [styles.card, isDesktop && styles.desktopCard, pressed && styles.pressed]}
      >
        <View style={styles.icon}><AppIcon name="sparkles-outline" size={24} color={colors.primary} /></View>
        <View style={styles.copy}>
          <Text style={styles.label}>{t("Оформление")}</Text>
          <Text style={styles.description}>{translatePair('Тема и фон приложения', 'App theme and background')}</Text>
        </View>
        <AppIcon name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Открыть профиль")}
        onPress={() => router.push('/profile')}
        style={({ pressed }) => [styles.card, isDesktop && styles.desktopCard, pressed && styles.pressed]}
      >
        <View style={styles.icon}>
          <AppIcon name="person-outline" size={24} color={colors.primary} />
        </View>
        <View style={styles.copy}>
          <Text style={styles.label}>{t("Профиль")}</Text>
          <Text style={styles.description}>{translatePair('Наша пара и настройки', 'Our relationship and settings')}</Text>
        </View>
        <AppIcon name="chevron-forward" size={20} color={colors.muted} />
      </Pressable>
      </View>
    </AppScreen>
  );
}

const styles = createThemedStyles({
  grid: { gap: spacing.md },
  desktopGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.surface,
  },
  desktopCard: { flexBasis: '48%', flexGrow: 1, maxWidth: '49%' },
  icon: {
    width: 48, height: 48, borderRadius: radii.md,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.softAccent,
  },
  copy: { flex: 1, gap: spacing.xs },
  envelopeFrame: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  envelope: { width: 48, height: 32 },
  desktopEnvelopeFrame: { width: 64, height: 56 },
  desktopEnvelope: { width: 64, height: 44 },
  label: { ...typography.cardTitle, color: colors.text },
  description: { ...typography.caption, color: colors.muted },
  pressed: { transform: [{ scale: 1.02 }] },
});
