import { showNotificationPermissionDialog } from '@/utils/notificationPermissionDialog';
import { t, translatePair } from '@/i18n';
import { AppIcon } from '@/components/AppIcon';
import * as Haptics from 'expo-haptics';
import { Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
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
import { useDialog } from '@/context/DialogContext';
import { useReminders } from '@/context/ReminderContext';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';
import { formatRelationshipDate } from '@/utils/dates';

export default function ProfileScreen() {
  const { language, setLanguage, storageWarning } = useLocale();
  const { user, couple, signOut, deleteAccount, updateDisplayName } = useApp();
  const { showDialog } = useDialog();
  const {
    enabled: remindersEnabled,
    initializing: remindersInitializing,
    setEnabled: setRemindersEnabled,
    openSystemSettings,
  } = useReminders();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [nameSaving, setNameSaving] = useState(false);
  const [photoPickerVisible, setPhotoPickerVisible] = useState(false);
  const [languagePickerVisible, setLanguagePickerVisible] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<typeof language>(language);
  const [languageSaving, setLanguageSaving] = useState(false);
  const [accountDeleting, setAccountDeleting] = useState(false);
  const [relationshipDateEditorVisible, setRelationshipDateEditorVisible] = useState(false);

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

  if (!user || !couple) {
    return null;
  }

  return (
    <AppScreen>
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
        <Text style={styles.sectionTitle}>{t("Фото профиля")}</Text>
        <View style={styles.detailsCard}>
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
        </View>
      </View>

      <ProfilePhotoModal visible={photoPickerVisible} onClose={() => setPhotoPickerVisible(false)} />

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
            accessibilityLabel={translatePair('Выбрать язык приложения', 'Choose app language')}
            accessibilityState={{ expanded: languagePickerVisible }}
            onPress={() => { setSelectedLanguage(language); setLanguagePickerVisible(true); }}
            style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}
          >
            <View style={styles.detailIcon}><AppIcon name="language-outline" size={20} color={colors.primary} /></View>
            <View style={styles.detailCopy}>
              <Text style={styles.detailValue}>{language === 'en' ? 'Language' : t("Язык")}</Text>
              <Text style={styles.detailLabel}>{language === 'en' ? 'English' : t("Русский")}</Text>
            </View>
            <AppIcon name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
          {storageWarning ? <Text accessibilityRole="alert" style={styles.detailLabel}>
            {translatePair("Язык изменён, но настройку не удалось сохранить. После перезапуска она может сброситься.", "Language changed, but could not be saved. It may reset when you reopen the app.")}
          </Text> : null}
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

      <Modal
        transparent
        animationType="fade"
        visible={languagePickerVisible}
        statusBarTranslucent
        onRequestClose={() => { if (!languageSaving) setLanguagePickerVisible(false); }}
      >
        <SafeAreaView style={styles.themeModalBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={translatePair('Закрыть выбор языка', 'Close language selection')}
            style={StyleSheet.absoluteFill}
            disabled={languageSaving}
            onPress={() => setLanguagePickerVisible(false)}
          />
          <View style={styles.themeModalCard}>
            <Text style={styles.themeModalTitle}>{translatePair('Язык приложения', 'App language')}</Text>
            <View style={styles.languageOptions}>
              {(['ru', 'en'] as const).map((option) => (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selectedLanguage === option }}
                  disabled={languageSaving}
                  onPress={() => setSelectedLanguage(option)}
                  style={({ pressed }) => [styles.languageOption, selectedLanguage === option && styles.languageOptionSelected, pressed && styles.pressed]}
                >
                  <Text style={styles.detailValue}>{option === 'ru' ? 'Русский' : 'English'}</Text>
                  {selectedLanguage === option ? <AppIcon name="checkmark-circle" size={22} color={colors.primary} /> : null}
                </Pressable>
              ))}
            </View>
            <AppButton
              label={translatePair('Сохранить', 'Save')}
              loading={languageSaving}
              onPress={async () => {
                setLanguageSaving(true);
                try {
                  await setLanguage(selectedLanguage);
                  setLanguagePickerVisible(false);
                } finally {
                  setLanguageSaving(false);
                }
              }}
            />
          </View>
        </SafeAreaView>
      </Modal>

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
  themeModalTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },
  languageOptions: {
    gap: spacing.sm,
  },
  languageOption: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
  },
  languageOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.softAccent,
  },
});
