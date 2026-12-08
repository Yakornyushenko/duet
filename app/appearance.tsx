import { t, translatePair } from '@/i18n';
import { AppIcon } from '@/components/AppIcon';
import { AppBackground } from '@/components/AppBackground';
import { AppButton } from '@/components/AppButton';
import { AppScreen } from '@/components/AppScreen';
import { BackButton } from '@/components/BackButton';
import { type BackgroundPattern, useBackground } from '@/context/BackgroundContext';
import { useDialog } from '@/context/DialogContext';
import { useLocale } from '@/context/LocaleContext';
import { useTheme } from '@/context/ThemeContext';
import { colors, createThemedStyles, radii, spacing, type ThemeName, themePalettes, typography } from '@/theme/tokens';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const themeLabels: Record<ThemeName, string> = {
  rose: 'Розовая', emerald: 'Изумрудная', honey: 'Медовая',
  sapphire: 'Сапфировая', terracotta: 'Терракотовая', graphite: 'Графитовая',
};
const backgroundLabels: Record<BackgroundPattern, string> = {
  solid: 'Без узора', hearts: 'Сердечки', stars: 'Звёзды',
  constellation: 'Созвездие', heartsSparkles: 'Сердца и искры',
};

export default function AppearanceScreen() {
  useLocale();
  const { showDialog } = useDialog();
  const { theme, setTheme, iconSyncFailed } = useTheme();
  const { backgroundPattern, setBackgroundPattern } = useBackground();
  const [themePickerVisible, setThemePickerVisible] = useState(false);
  const [backgroundPickerVisible, setBackgroundPickerVisible] = useState(false);
  const [themeSaving, setThemeSaving] = useState(false);
  const [backgroundSaving, setBackgroundSaving] = useState(false);

  const changeTheme = async (next: ThemeName) => {
    if (next === theme) { setThemePickerVisible(false); return; }
    setThemeSaving(true);
    try {
      await setTheme(next);
      setThemePickerVisible(false);
    } catch (error) {
      showDialog({
        title: t('Не получилось изменить тему'),
        message: error instanceof Error ? error.message : t('Попробуйте ещё раз.'),
        tone: 'danger',
      });
    } finally { setThemeSaving(false); }
  };

  const changeBackground = async (next: BackgroundPattern) => {
    if (next === backgroundPattern) { setBackgroundPickerVisible(false); return; }
    setBackgroundSaving(true);
    try {
      await setBackgroundPattern(next);
      await Haptics.selectionAsync();
      setBackgroundPickerVisible(false);
    } catch (error) {
      showDialog({
        title: t('Не получилось изменить фон'),
        message: error instanceof Error ? error.message : t('Попробуйте ещё раз.'),
        tone: 'danger',
      });
    } finally { setBackgroundSaving(false); }
  };

  return (
    <AppScreen>
      <View style={styles.header}>
        <BackButton accessibilityLabel={translatePair('Назад в Ещё', 'Back to More')}
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/more')} />
        <Text style={styles.title}>{t('Оформление')}</Text>
      </View>
      <View style={styles.card}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Тема приложения')}
          accessibilityState={{ expanded: themePickerVisible }} onPress={() => setThemePickerVisible(true)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <View style={styles.icon}><AppIcon name="sparkles-outline" size={20} color={colors.primary} /></View>
          <View style={styles.copy}>
            <Text style={styles.value}>{t('Тема приложения')}</Text>
            <Text style={styles.label}>{t(themeLabels[theme])}</Text>
          </View>
          <AppIcon name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>
        <View style={styles.separator} />
        <Pressable accessibilityRole="button" accessibilityLabel={t('Фон приложения')}
          accessibilityState={{ expanded: backgroundPickerVisible }} onPress={() => setBackgroundPickerVisible(true)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <View style={styles.icon}><AppIcon name="image-outline" size={20} color={colors.primary} /></View>
          <View style={styles.copy}>
            <Text style={styles.value}>{t('Фон приложения')}</Text>
            <Text style={styles.label}>{t(backgroundLabels[backgroundPattern])}</Text>
          </View>
          <AppIcon name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>
      </View>

      <Modal transparent animationType="fade" visible={themePickerVisible} statusBarTranslucent
        onRequestClose={() => { if (!themeSaving) setThemePickerVisible(false); }}>
        <SafeAreaView style={styles.backdrop}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Закрыть выбор темы')}
            style={StyleSheet.absoluteFill} disabled={themeSaving} onPress={() => setThemePickerVisible(false)} />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('Тема приложения')}</Text>
            <Text style={styles.label}>{t('Выберите настроение интерфейса')}</Text>
            <View style={styles.restartNote}>
              <AppIcon name="refresh-outline" size={20} color={colors.secondary} />
              <Text style={styles.restartText}>{t('После смены темы приложение перезапустится')}</Text>
            </View>
            {iconSyncFailed ? <Text style={[styles.restartText, { color: colors.danger }]}>
              {translatePair('Тема изменена, но иконку не удалось обновить. Установите новую версию приложения и попробуйте снова.', 'The theme changed, but the app icon could not be updated. Install the latest version and try again.')}
            </Text> : null}
            <View style={styles.options}>
              {(Object.keys(themeLabels) as ThemeName[]).map((option) => {
                const palette = themePalettes[option];
                return <Pressable key={option} accessibilityRole="button"
                  accessibilityLabel={translatePair(`Выбрать тему «${t(themeLabels[option])}»`, `Select ${t(themeLabels[option])} theme`)}
                  accessibilityState={{ selected: theme === option, disabled: themeSaving }} disabled={themeSaving}
                  onPress={() => void changeTheme(option)}
                  style={({ pressed }) => [styles.themeOption, { backgroundColor: pressed ? palette.primaryPressed : palette.primary }, themeSaving && styles.disabled]}>
                  <Text style={[styles.themeOptionText, { color: palette.onPrimary }]}>{t(themeLabels[option])}</Text>
                  {theme === option ? <AppIcon name="checkmark-circle" size={22} color={palette.onPrimary} /> : null}
                </Pressable>;
              })}
            </View>
            <AppButton label={t('Отмена')} variant="ghost" disabled={themeSaving} onPress={() => setThemePickerVisible(false)} />
          </View>
        </SafeAreaView>
      </Modal>

      <Modal transparent animationType="fade" visible={backgroundPickerVisible} statusBarTranslucent
        onRequestClose={() => { if (!backgroundSaving) setBackgroundPickerVisible(false); }}>
        <SafeAreaView style={styles.backdrop}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Закрыть выбор фона')}
            style={StyleSheet.absoluteFill} disabled={backgroundSaving} onPress={() => setBackgroundPickerVisible(false)} />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('Фон приложения')}</Text>
            <Text style={styles.label}>{t('Выберите декоративный узор')}</Text>
            <View style={styles.options}>
              {(Object.keys(backgroundLabels) as BackgroundPattern[]).map((option) => (
                <Pressable key={option} accessibilityRole="button"
                  accessibilityLabel={translatePair(`Выбрать фон «${t(backgroundLabels[option])}»`, `Select ${t(backgroundLabels[option])} background`)}
                  accessibilityState={{ selected: backgroundPattern === option, disabled: backgroundSaving }}
                  disabled={backgroundSaving} onPress={() => void changeBackground(option)}
                  style={({ pressed }) => [styles.backgroundOption, backgroundPattern === option && styles.selected, pressed && styles.pressed, backgroundSaving && styles.disabled]}>
                  <View style={styles.preview}><AppBackground pattern={option} /></View>
                  <Text style={styles.backgroundText}>{t(backgroundLabels[option])}</Text>
                  {backgroundPattern === option ? <AppIcon name="checkmark-circle" size={22} color={colors.primary} /> : null}
                </Pressable>
              ))}
            </View>
            <AppButton label={t('Отмена')} variant="ghost" disabled={backgroundSaving} onPress={() => setBackgroundPickerVisible(false)} />
          </View>
        </SafeAreaView>
      </Modal>
    </AppScreen>
  );
}

const styles = createThemedStyles({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xxxl },
  title: { ...typography.title, color: colors.text },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, paddingHorizontal: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  icon: { width: 42, height: 42, borderRadius: radii.sm, backgroundColor: colors.softAccent, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 2 },
  value: { ...typography.body, color: colors.text },
  label: { ...typography.caption, color: colors.muted },
  separator: { height: 1, marginLeft: 54, backgroundColor: colors.border },
  pressed: { opacity: 0.68 },
  disabled: { opacity: 0.55 },
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.xl, backgroundColor: colors.overlay },
  modalCard: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: spacing.lg, padding: spacing.xl, borderRadius: radii.xl, backgroundColor: colors.surface },
  modalTitle: { ...typography.sectionTitle, color: colors.text },
  options: { gap: spacing.md },
  restartNote: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radii.sm, backgroundColor: colors.softAccent },
  restartText: { ...typography.label, flex: 1, color: colors.secondary },
  themeOption: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, borderRadius: radii.md },
  themeOptionText: { ...typography.body, fontWeight: '700' },
  backgroundOption: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm, paddingRight: spacing.lg, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, backgroundColor: colors.surface },
  selected: { borderColor: colors.primary },
  preview: { width: 82, height: 46, overflow: 'hidden', borderRadius: radii.sm, backgroundColor: colors.background },
  backgroundText: { ...typography.body, flex: 1, color: colors.text, fontWeight: '600' },
});
