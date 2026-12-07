import { showNotificationPermissionDialog } from '@/utils/notificationPermissionDialog';
import { t, isEnglish, translatePair } from '@/i18n';
import { AppIcon } from '@/components/AppIcon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Href, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { AppBackground } from '@/components/AppBackground';
import { AppInput } from '@/components/AppInput';
import { AppScreen } from '@/components/AppScreen';
import { BackButton } from '@/components/BackButton';
import { quotedAppName } from '@/config/app';
import { InvitePartnerCallout } from '@/components/InvitePartnerCallout';
import { PairAvatars } from '@/components/PairAvatars';
import { ProfilePhotoModal } from '@/components/ProfilePhotoModal';
import { IntimateQuestionSettings } from '@/components/IntimateQuestionSettings';
import { RelationshipDateEditor } from '@/components/RelationshipDateEditor';
import { useApp } from '@/context/AppContext';
import { useLocale } from '@/context/LocaleContext';
import { type BackgroundPattern, useBackground } from '@/context/BackgroundContext';
import { useDialog } from '@/context/DialogContext';
import { useReminders } from '@/context/ReminderContext';
import { useTheme } from '@/context/ThemeContext';
import { colors, createThemedStyles, radii, spacing, type AppColors, type ThemeName, themePalettes, typography } from '@/theme/tokens';
import { formatRelationshipDate } from '@/utils/dates';

type ThemeOptionButtonProps = {
  label: string;
  palette: AppColors;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
};

type BackgroundOptionButtonProps = {
  label: string;
  pattern: BackgroundPattern;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
};

const themeLabels: Record<ThemeName, string> = {
  rose: 'Розовая',
  emerald: 'Изумрудная',
  honey: 'Медовая',
  sapphire: 'Сапфировая',
  terracotta: 'Терракотовая',
  graphite: 'Графитовая',
};

const backgroundLabels: Record<BackgroundPattern, string> = {
  solid: 'Без узора',
  hearts: 'Сердечки',
  stars: 'Звёзды',
  constellation: 'Созвездие',
  heartsSparkles: 'Сердца и искры',
};

let profileScrollOffsetToRestore: number | null = null;
const PROFILE_THEME_SCROLL_STORAGE_KEY = 'duet:profile-theme-scroll-offset';

function ThemeOptionButton({ label, palette, selected, disabled, onPress }: ThemeOptionButtonProps) {
  useLocale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isEnglish() ? `Select ${label} theme` : `Выбрать тему «${label}»`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.themeOptionButton,
        { backgroundColor: pressed ? palette.primaryPressed : palette.primary },
        disabled && styles.themeOptionButtonDisabled,
      ]}
    >
      <Text style={[styles.themeOptionLabel, { color: palette.onPrimary }]}>{label}</Text>
      {selected ? <AppIcon name="checkmark-circle" size={22} color={palette.onPrimary} /> : null}
    </Pressable>
  );
}

function BackgroundOptionButton({ label, pattern, selected, disabled, onPress }: BackgroundOptionButtonProps) {
  useLocale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isEnglish() ? `Select ${label} background` : `Выбрать фон «${label}»`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.backgroundOptionButton,
        selected && styles.backgroundOptionButtonSelected,
        pressed && styles.backgroundOptionButtonPressed,
        disabled && styles.themeOptionButtonDisabled,
      ]}
    >
      <View style={styles.backgroundOptionPreview}>
        <AppBackground pattern={pattern} />
      </View>
      <Text style={styles.backgroundOptionLabel}>{label}</Text>
      {selected ? <AppIcon name="checkmark-circle" size={22} color={colors.primary} /> : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { language, setLanguage, storageWarning } = useLocale();
  const { user, couple, signOut, deleteAccount, updateDisplayName } = useApp();
  const { showDialog } = useDialog();
  const { theme, setTheme, iconSyncFailed } = useTheme();
  const { backgroundPattern, setBackgroundPattern } = useBackground();
  const {
    enabled: remindersEnabled,
    initializing: remindersInitializing,
    setEnabled: setRemindersEnabled,
    openSystemSettings,
  } = useReminders();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [nameSaving, setNameSaving] = useState(false);
  const [photoPickerVisible, setPhotoPickerVisible] = useState(false);
  const [themeSaving, setThemeSaving] = useState(false);
  const [themePickerVisible, setThemePickerVisible] = useState(false);
  const [backgroundSaving, setBackgroundSaving] = useState(false);
  const [backgroundPickerVisible, setBackgroundPickerVisible] = useState(false);
  const [accountDeleting, setAccountDeleting] = useState(false);
  const [relationshipDateEditorVisible, setRelationshipDateEditorVisible] = useState(false);
  const profileScrollOffset = useRef(0);
  const [initialScrollOffset, setInitialScrollOffset] = useState<number>();
  const [scrollOffsetReady, setScrollOffsetReady] = useState(false);

  useEffect(() => {
    const offset = profileScrollOffsetToRestore;
    profileScrollOffsetToRestore = null;

    if (offset !== null) {
      setInitialScrollOffset(offset);
      setScrollOffsetReady(true);
      return;
    }

    let cancelled = false;
    void AsyncStorage.getItem(PROFILE_THEME_SCROLL_STORAGE_KEY)
      .then((storedOffset) => {
        if (cancelled) return;
        const parsedOffset = storedOffset === null ? undefined : Number(storedOffset);
        setInitialScrollOffset(Number.isFinite(parsedOffset) ? parsedOffset : undefined);
        void AsyncStorage.removeItem(PROFILE_THEME_SCROLL_STORAGE_KEY);
      })
      .finally(() => {
        if (!cancelled) setScrollOffsetReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setDisplayName(user?.displayName ?? '');
  }, [user?.displayName]);

  const saveDisplayName = async () => {
    const normalizedName = displayName.trim();
    if (!normalizedName) {
      showDialog({
        title: t("Проверьте имя"),
        message: t("Имя не может быть пустым."),
        tone: 'warning',
      });
      return;
    }
    if (normalizedName === user?.displayName) {
      return;
    }

    try {
      setNameSaving(true);
      await updateDisplayName(normalizedName);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      showDialog({
        title: t("Не получилось изменить имя"),
        message: error instanceof Error ? error.message : t("Попробуйте ещё раз."),
        tone: 'danger',
      });
    } finally {
      setNameSaving(false);
    }
  };

  const changeRemindersEnabled = async (enabled: boolean) => {
    const updated = await setRemindersEnabled(enabled);
    if (!updated) {
      showNotificationPermissionDialog(showDialog, openSystemSettings);
    }
  };

  const changeTheme = async (nextTheme: ThemeName) => {
    if (nextTheme === theme) {
      setThemePickerVisible(false);
      return;
    }

    try {
      setThemeSaving(true);
      profileScrollOffsetToRestore = profileScrollOffset.current;
      await AsyncStorage.setItem(PROFILE_THEME_SCROLL_STORAGE_KEY, String(profileScrollOffset.current));
      await setTheme(nextTheme);
      setThemePickerVisible(false);
    } catch (error) {
      profileScrollOffsetToRestore = null;
      void AsyncStorage.removeItem(PROFILE_THEME_SCROLL_STORAGE_KEY);
      showDialog({
        title: t("Не получилось изменить тему"),
        message: error instanceof Error ? error.message : t("Попробуйте ещё раз."),
        tone: 'danger',
      });
    } finally {
      setThemeSaving(false);
    }
  };

  const changeBackground = async (nextPattern: BackgroundPattern) => {
    if (nextPattern === backgroundPattern) {
      setBackgroundPickerVisible(false);
      return;
    }

    try {
      setBackgroundSaving(true);
      await setBackgroundPattern(nextPattern);
      await Haptics.selectionAsync();
      setBackgroundPickerVisible(false);
    } catch (error) {
      showDialog({
        title: t("Не получилось изменить фон"),
        message: error instanceof Error ? error.message : t("Попробуйте ещё раз."),
        tone: 'danger',
      });
    } finally {
      setBackgroundSaving(false);
    }
  };

  if (!user || !couple || !scrollOffsetReady) {
    return null;
  }

  return (
    <AppScreen
      initialScrollOffset={initialScrollOffset}
      onScrollOffsetChange={(offset) => { profileScrollOffset.current = offset; }}
    >
      <View style={styles.header}>
        <BackButton accessibilityLabel={t("Назад в Ещё")}
          onPress={() => router.canGoBack() ? router.back() : router.replace('/more')} />
        <Text style={styles.title}>{t("Профиль")}</Text>
      </View>

      <View style={styles.coupleCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Настроить фото профиля")}
          accessibilityState={{ expanded: photoPickerVisible }}
          onPress={() => setPhotoPickerVisible(true)}
          style={({ pressed }) => pressed && styles.pressed}
        >
        <PairAvatars
          firstName={user.displayName}
          secondName={couple.partnerName}
          firstPhotoUrl={user.avatarUrl}
          secondPhotoUrl={couple.partnerAvatarUrl}
          size={64}
        />
        </Pressable>
        <View style={styles.centeredCopy}>
          <Text style={styles.coupleName}>{user.displayName}{couple.partnerName ? ` + ${couple.partnerName}` : ''}</Text>
          <View style={styles.connectedRow}>
            <AppIcon name="checkmark-circle" size={18} color={colors.success} />
            <Text style={styles.connected}>{couple.partnerName ? t("Вы связаны") : t("Личное пространство")}</Text>
          </View>
        </View>
      </View>

      {!couple.partnerName && (
        <View style={styles.partnerInvite}>
          <InvitePartnerCallout onPress={() => router.push('/pair')} />
        </View>
      )}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("О паре")}</Text>
        <View style={styles.detailsCard}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Изменить дату начала отношений")}
            onPress={() => setRelationshipDateEditorVisible(true)}
            style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
          >
            <View style={styles.detailIcon}>
              <AppIcon name="heart-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.detailCopy}>
              <Text style={styles.detailLabel}>{t("Вместе с")}</Text>
              <Text style={styles.detailValue}>{couple.relationshipStartedAt ? formatRelationshipDate(couple.relationshipStartedAt) : t("Добавить дату")}</Text>
            </View>
            <AppIcon name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
        </View>
      </View>

      <RelationshipDateEditor
        visible={relationshipDateEditorVisible}
        onClose={() => setRelationshipDateEditorVisible(false)}
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("Ваш профиль")}</Text>
        <View style={styles.profileForm}>
          <AppInput
            label={t("Имя")}
            value={displayName}
            onChangeText={setDisplayName}
            maxLength={50}
            autoCapitalize="words"
            textContentType="name"
            onSubmitEditing={() => void saveDisplayName()}
          />
          <AppButton
            label={t("Сохранить имя")}
            onPress={() => void saveDisplayName()}
            loading={nameSaving}
            disabled={displayName.trim() === user.displayName}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("Оформление")}</Text>
        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}><AppIcon name="language-outline" size={20} color={colors.primary} /></View>
            <View style={styles.detailCopy}>
              <Text style={styles.detailValue}>{language === 'en' ? 'Language' : t("Язык")}</Text>
              <Text style={styles.detailLabel}>{language === 'en' ? 'English' : t("Русский")}</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            {(['ru', 'en'] as const).map((option) => (
              <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: language === option }}
                onPress={() => void setLanguage(option)} style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
                <Text style={{ color: language === option ? colors.primary : colors.text }}>
                  {option === 'ru' ? t("Русский") : 'English'}{language === option ? ' ✓' : ''}
                </Text>
              </Pressable>
            ))}
          </View>
          {storageWarning ? <Text accessibilityRole="alert" style={styles.detailLabel}>
            {translatePair("Язык изменён, но настройку не удалось сохранить. После перезапуска она может сброситься.", "Language changed, but could not be saved. It may reset when you reopen the app.")}
          </Text> : null}
          <View style={styles.separator} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Фото профиля")}
            accessibilityHint={t("Открыть настройку фото профиля")}
            accessibilityState={{ expanded: photoPickerVisible }}
            onPress={() => setPhotoPickerVisible(true)}
            style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
          >
            <View style={styles.detailIcon}>
              <AppIcon name="camera-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.detailCopy}>
              <Text style={styles.detailValue}>{t("Фото профиля")}</Text>
              <Text style={styles.detailLabel}>{user.avatarPath ? t("Фото добавлено") : t("Добавить фото")}</Text>
            </View>
            <AppIcon name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
          <View style={styles.separator} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Тема приложения")}
            accessibilityHint={t("Открыть выбор темы")}
            accessibilityState={{ expanded: themePickerVisible }}
            onPress={() => setThemePickerVisible(true)}
            style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
          >
            <View style={styles.detailIcon}>
              <AppIcon name="sparkles-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.detailCopy}>
              <Text style={styles.detailValue}>{t("Тема приложения")}</Text>
              <Text style={styles.detailLabel}>{t(themeLabels[theme])}</Text>
            </View>
            <AppIcon name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
          <View style={styles.separator} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Фон приложения")}
            accessibilityHint={t("Открыть выбор фонового узора")}
            accessibilityState={{ expanded: backgroundPickerVisible }}
            onPress={() => setBackgroundPickerVisible(true)}
            style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
          >
            <View style={styles.detailIcon}>
              <AppIcon name="image-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.detailCopy}>
              <Text style={styles.detailValue}>{t("Фон приложения")}</Text>
              <Text style={styles.detailLabel}>{t(backgroundLabels[backgroundPattern])}</Text>
            </View>
            <AppIcon name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
        </View>
      </View>

      <ProfilePhotoModal visible={photoPickerVisible} onClose={() => setPhotoPickerVisible(false)} />

      <Modal
        transparent
        animationType="fade"
        visible={themePickerVisible}
        statusBarTranslucent
        onRequestClose={() => {
          if (!themeSaving) setThemePickerVisible(false);
        }}
      >
        <SafeAreaView style={styles.themeModalBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Закрыть выбор темы")}
            style={StyleSheet.absoluteFill}
            disabled={themeSaving}
            onPress={() => setThemePickerVisible(false)}
          />
          <View style={styles.themeModalCard}>
            <View style={styles.themeModalHeader}>
              <Text style={styles.themeModalTitle}>{t("Тема приложения")}</Text>
              <Text style={styles.themeModalSubtitle}>{t("Выберите настроение интерфейса")}</Text>
            </View>
            <View style={styles.themeRestartNote}>
              <AppIcon name="refresh-outline" size={20} color={colors.secondary} />
              <Text style={styles.themeRestartNoteText}>
                {t("После смены темы приложение перезапустится")}</Text>
            </View>
            {iconSyncFailed ? <Text style={[styles.themeRestartNoteText, { color: colors.danger }]}>
              {translatePair('Тема изменена, но иконку не удалось обновить. Установите новую версию приложения и попробуйте снова.', 'The theme changed, but the app icon could not be updated. Install the latest version and try again.')}
            </Text> : null}
            <View style={styles.themeOptions}>
              <ThemeOptionButton
                label={t("Розовая")}
                palette={themePalettes.rose}
                selected={theme === 'rose'}
                disabled={themeSaving}
                onPress={() => void changeTheme('rose')}
              />
              <ThemeOptionButton
                label={t("Изумрудная")}
                palette={themePalettes.emerald}
                selected={theme === 'emerald'}
                disabled={themeSaving}
                onPress={() => void changeTheme('emerald')}
              />
              <ThemeOptionButton
                label={t("Медовая")}
                palette={themePalettes.honey}
                selected={theme === 'honey'}
                disabled={themeSaving}
                onPress={() => void changeTheme('honey')}
              />
              <ThemeOptionButton
                label={t("Сапфировая")}
                palette={themePalettes.sapphire}
                selected={theme === 'sapphire'}
                disabled={themeSaving}
                onPress={() => void changeTheme('sapphire')}
              />
              <ThemeOptionButton
                label={t("Терракотовая")}
                palette={themePalettes.terracotta}
                selected={theme === 'terracotta'}
                disabled={themeSaving}
                onPress={() => void changeTheme('terracotta')}
              />
              <ThemeOptionButton
                label={t("Графитовая")}
                palette={themePalettes.graphite}
                selected={theme === 'graphite'}
                disabled={themeSaving}
                onPress={() => void changeTheme('graphite')}
              />
            </View>
            <AppButton
              label={t("Отмена")}
              variant="ghost"
              disabled={themeSaving}
              onPress={() => setThemePickerVisible(false)}
            />
          </View>
        </SafeAreaView>
      </Modal>

      <Modal
        transparent
        animationType="fade"
        visible={backgroundPickerVisible}
        statusBarTranslucent
        onRequestClose={() => {
          if (!backgroundSaving) setBackgroundPickerVisible(false);
        }}
      >
        <SafeAreaView style={styles.themeModalBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Закрыть выбор фона")}
            style={StyleSheet.absoluteFill}
            disabled={backgroundSaving}
            onPress={() => setBackgroundPickerVisible(false)}
          />
          <View style={styles.themeModalCard}>
            <View style={styles.themeModalHeader}>
              <Text style={styles.themeModalTitle}>{t("Фон приложения")}</Text>
              <Text style={styles.themeModalSubtitle}>{t("Выберите декоративный узор")}</Text>
            </View>
            <View style={styles.themeOptions}>
              {(Object.entries(backgroundLabels) as [BackgroundPattern, string][]).map(([pattern, label]) => (
                <BackgroundOptionButton
                  key={pattern}
                  label={t(label)}
                  pattern={pattern}
                  selected={backgroundPattern === pattern}
                  disabled={backgroundSaving}
                  onPress={() => void changeBackground(pattern)}
                />
              ))}
            </View>
            <AppButton
              label={t("Отмена")}
              variant="ghost"
              disabled={backgroundSaving}
              onPress={() => setBackgroundPickerVisible(false)}
            />
          </View>
        </SafeAreaView>
      </Modal>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("Настройки аккаунта")}</Text>
        <IntimateQuestionSettings />
        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <AppIcon name="notifications-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.detailCopy}>
              <Text style={styles.detailValue}>{t("Напоминания")}</Text>
              <Text style={styles.detailLabel}>
                {remindersEnabled ? t("Включены для выбранных дат") : t("Выключены")}
              </Text>
            </View>
            <Switch
              accessibilityLabel={t("Напоминания")}
              value={remindersEnabled}
              disabled={remindersInitializing}
              onValueChange={(value) => void changeRemindersEnabled(value)}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>
          <View style={styles.separator} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Открыть системные настройки уведомлений")}
            onPress={() => void openSystemSettings()}
            style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
          >
            <View style={styles.detailIcon}>
              <AppIcon name="volume-medium-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.detailCopy}>
              <Text style={styles.detailValue}>{t("Настройки уведомлений")}</Text>
              <Text style={styles.detailLabel}>{t("Звук и вибрация настраиваются в системе")}</Text>
            </View>
            <AppIcon name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
          <View style={styles.separator} />
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={language === 'en' ? 'Open Privacy Policy' : t("Открыть политику конфиденциальности")}
            onPress={() => router.push('/privacy' as Href)}
            style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
          >
            <View style={styles.detailIcon}>
              <AppIcon name="shield-checkmark-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.detailCopy}>
              <Text style={styles.detailValue}>{language === 'en' ? 'Privacy Policy' : t("Конфиденциальность")}</Text>
              <Text style={styles.detailLabel}>{language === 'en' ? 'How your data is used and protected' : t("Обработка и защита ваших данных")}</Text>
            </View>
            <AppIcon name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
        </View>
      </View>

      <View style={styles.logoutButton}>
        <AppButton
          label={t("Удалить аккаунт и данные")}
          variant="dangerOutline"
          loading={accountDeleting}
          onPress={() =>
            showDialog({
              title: t("Удалить аккаунт навсегда?"),
              message: t("Аккаунт, профиль, ваши ответы, даты, желания, комментарии, push-токены и загруженные фотографии будут удалены. Совместные материалы без однозначного автора могут остаться у партнёра без связи с вашим аккаунтом. Это действие нельзя отменить."),
              tone: 'danger',
              actions: [
                {
                  label: t("Удалить навсегда"),
                  variant: 'danger',
                  onPress: async () => {
                    try {
                      setAccountDeleting(true);
                      await deleteAccount();
                      router.replace('/auth');
                    } catch (error) {
                      showDialog({
                        title: t("Не получилось удалить аккаунт"),
                        message: error instanceof Error ? error.message : t("Проверьте подключение и попробуйте ещё раз."),
                        tone: 'danger',
                      });
                    } finally {
                      setAccountDeleting(false);
                    }
                  },
                },
                { label: t("Отмена"), variant: 'ghost' },
              ],
            })
          }
        />
        <AppButton
          label={t("Как удаляются данные")}
          variant="ghost"
          onPress={() => router.push('/delete-account' as Href)}
        />
        <AppButton
          label={t("Выйти из аккаунта")}
          variant="secondary"
          onPress={() =>
            showDialog({
              title: t("Выйти из аккаунта?"),
              message: t("Общие даты останутся сохранены."),
              tone: 'danger',
              actions: [
                {
                  label: t("Выйти"),
                  variant: 'danger',
                  onPress: async () => {
                    try {
                      await signOut();
                      router.replace('/');
                    } catch (error) {
                      showDialog({
                        title: t("Не получилось выйти"),
                        message: error instanceof Error ? error.message : t("Попробуйте ещё раз."),
                        tone: 'danger',
                      });
                    }
                  },
                },
                { label: t("Отмена"), variant: 'ghost' },
              ],
            })
          }
        />
      </View>
    </AppScreen>
  );
}

const styles = createThemedStyles({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xxxl,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  coupleCard: {
    alignItems: 'center',
    gap: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xxl,
  },
  partnerInvite: {
    marginTop: spacing.lg,
  },
  centeredCopy: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  coupleName: {
    ...typography.sectionTitle,
    color: colors.text,
  },
  connectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  connected: {
    ...typography.label,
    color: colors.success,
  },
  section: {
    gap: spacing.md,
    marginTop: spacing.xxxl,
  },
  sectionTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },
  detailsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
  },
  profileForm: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  detailIcon: {
    width: 42,
    height: 42,
    borderRadius: radii.sm,
    backgroundColor: colors.softAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailCopy: {
    flex: 1,
    gap: 2,
  },
  detailLabel: {
    ...typography.caption,
    color: colors.muted,
  },
  detailValue: {
    ...typography.body,
    color: colors.text,
  },
  separator: {
    height: 1,
    marginLeft: 54,
    backgroundColor: colors.border,
  },
  logoutButton: {
    marginTop: spacing.huge,
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.68,
  },
  themeModalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.overlay,
  },
  themeModalCard: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
  },
  themeModalHeader: {
    gap: spacing.xs,
  },
  themeModalTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },
  themeModalSubtitle: {
    ...typography.body,
    color: colors.muted,
  },
  themeRestartNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.softAccent,
  },
  themeRestartNoteText: {
    ...typography.label,
    flex: 1,
    color: colors.secondary,
  },
  themeOptions: {
    gap: spacing.md,
  },
  themeOptionButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
  },
  themeOptionButtonDisabled: {
    opacity: 0.55,
  },
  themeOptionLabel: {
    ...typography.body,
    fontWeight: '700',
  },
  backgroundOptionButton: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    paddingRight: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  backgroundOptionButtonSelected: {
    borderColor: colors.primary,
  },
  backgroundOptionButtonPressed: {
    backgroundColor: colors.softAccent,
  },
  backgroundOptionPreview: {
    width: 82,
    height: 46,
    overflow: 'hidden',
    borderRadius: radii.sm,
    backgroundColor: colors.background,
  },
  backgroundOptionLabel: {
    ...typography.body,
    flex: 1,
    color: colors.text,
    fontWeight: '600',
  },
});
