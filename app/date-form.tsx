import { showNotificationPermissionDialog } from '@/utils/notificationPermissionDialog';
import { useLocale } from '@/context/LocaleContext';
import { t, isEnglish } from '@/i18n';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/AppIcon';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { AnimatedCollapsible } from '@/components/AnimatedCollapsible';
import { BackButton } from '@/components/BackButton';
import { DateCategoryPicker } from '@/components/DateCategoryPicker';
import { AppButton } from '@/components/AppButton';
import { AppDatePicker } from '@/components/AppDatePicker';
import { AppTimePicker } from '@/components/AppTimePicker';
import { EntityIconPicker } from '@/components/EntityIconPicker';
import { AppInput } from '@/components/AppInput';
import { AppScreen } from '@/components/AppScreen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { quotedAppName } from '@/config/app';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/context/DialogContext';
import { useReminders } from '@/context/ReminderContext';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';
import { DateCategory, EntityIcon, DateRecurrence } from '@/types/domain';
import { formatRelationshipDate, getNextOccurrence, parseDateOnly, toDateOnly } from '@/utils/dates';

export default function DateFormScreen() {
  useLocale();
  const params = useLocalSearchParams<{ id?: string | string[]; category?: string; date?: string | string[] }>();
  const eventId = Array.isArray(params.id) ? params.id[0] : params.id;
  const requestedDate = Array.isArray(params.date) ? params.date[0] : params.date;
  const initialDate = requestedDate && toDateOnly(parseDateOnly(requestedDate)) === requestedDate
    ? requestedDate
    : toDateOnly(new Date());
  const { events, categories, addEvent, updateEvent, deleteEvent } = useApp();
  const { showDialog } = useDialog();
  const {
    initializing: remindersInitializing,
    getEventSettings,
    setEnabled: setRemindersEnabled,
    saveEventSettings,
    removeEventSettings,
    openSystemSettings,
  } = useReminders();
  const existingEvent = events.find((event) => event.id === eventId);
  const [title, setTitle] = useState(existingEvent?.title ?? '');
  const [description, setDescription] = useState(existingEvent?.description ?? '');
  const [eventDate, setEventDate] = useState(existingEvent?.eventDate ?? initialDate);
  const [recurrence, setRecurrence] = useState<DateRecurrence>(existingEvent?.recurrence ?? 'none');
  const [icon, setIcon] = useState<EntityIcon>(existingEvent?.icon ?? 'heart');
  const [category, setCategory] = useState<DateCategory>(
    existingEvent?.category ?? categories.find((option) => option.value === params.category)?.value ?? categories[0]?.value ?? '',
  );
  useEffect(() => {
    if (!categories.some((item) => item.value === category)) setCategory(categories[0]?.value ?? '');
  }, [categories, category]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [notifications, setNotifications] = useState<{ date: string; time: string; text?: string }[]>([]);
  const [editingReminder, setEditingReminder] = useState<number | null>(null);
  const [reminderDatePicker, setReminderDatePicker] = useState(false);
  const deadline = toDateOnly(getNextOccurrence({ id: eventId ?? '', title, description, eventDate, recurrence, icon, category }));

  useEffect(() => {
    if (remindersInitializing) {
      return;
    }
    const settings = getEventSettings(existingEvent?.id);
    setReminderEnabled(settings.enabled);
    setNotifications(settings.notifications ?? (existingEvent ? settings.offsets.map((offset) => {
      const date = getNextOccurrence(existingEvent);
      date.setDate(date.getDate() - offset);
      return { date: toDateOnly(date), time: settings.time };
    }) : []));
  }, [existingEvent?.id, remindersInitializing]);

  const showNotificationSettingsDialog = () => {
    showNotificationPermissionDialog(showDialog, openSystemSettings);
  };

  const changeReminderEnabled = async (enabled: boolean) => {
    if (!enabled) {
      setReminderEnabled(false);
      return;
    }

    const permissionGranted = await setRemindersEnabled(true);
    if (permissionGranted) {
      setReminderEnabled(true);
    } else {
      showNotificationSettingsDialog();
    }
  };

  const updateReminder = (change: Partial<{ date: string; time: string }>) => {
    setNotifications((current) => current.map((item, index) => index === editingReminder ? { ...item, ...change } : item));
  };

  const save = async () => {
    if (title.trim().length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
      showDialog({
        title: t("Проверьте дату"),
        message: t("Добавьте название и выберите корректную дату."),
        tone: 'warning',
      });
      return;
    }
    if (reminderEnabled && notifications.length === 0) {
      showDialog({
        title: t("Когда напомнить?"),
        message: t("Настройте хотя бы одно уведомление."),
        tone: 'warning',
      });
      return;
    }
    if (reminderEnabled && notifications.some((item) => item.date > deadline
      || new Date(`${item.date}T${item.time}:00`) <= new Date())) {
      showDialog({
        title: t("Проверьте уведомления"),
        message: t("Выберите будущее время не позже дня события."),
        tone: 'warning',
      });
      return;
    }
    if (reminderEnabled && new Set(notifications.map((item) => `${item.date}T${item.time}`)).size !== notifications.length) {
      showDialog({ title: t("Одинаковые уведомления"), message: t("Выберите разное время для каждого уведомления."), tone: 'warning' });
      return;
    }

    try {
      setLoading(true);
      if (!categories.some((item) => item.value === category)) {
        showDialog({ title: t("Выберите категорию"), message: t("Добавьте категорию через меню «…» на главном экране раздела «Даты», затем выберите её для даты.") });
        return;
      }
      const input = { title: title.trim(), description: description.trim(), eventDate, recurrence, icon, category };
      const savedEvent = existingEvent
        ? await updateEvent(existingEvent.id, input)
        : await addEvent(input);
      await saveEventSettings(savedEvent.id, {
        enabled: reminderEnabled,
        offsets: [],
        time: '10:00',
        notifications,
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (error) {
      showDialog({
        title: t("Не получилось сохранить"),
        message: error instanceof Error ? error.message : t("Попробуйте ещё раз."),
        tone: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = () => {
    if (!existingEvent) {
      return;
    }
    showDialog({
      title: t("Удалить дату?"),
      message: t("Она исчезнет из общего календаря у обоих партнёров."),
      tone: 'danger',
      actions: [
        {
          label: t("Удалить"),
          variant: 'danger',
          onPress: async () => {
            try {
              await deleteEvent(existingEvent.id);
              await removeEventSettings(existingEvent.id);
              router.dismissTo('/(tabs)/dates');
            } catch (error) {
              showDialog({
                title: t("Не получилось удалить"),
                message: error instanceof Error ? error.message : t("Попробуйте ещё раз."),
                tone: 'danger',
              });
            }
          },
        },
        { label: t("Отмена"), variant: 'ghost' },
      ],
    });
  };

  return (
    <AppScreen>
      <View style={styles.header}>
        <BackButton onPress={() => router.back()} />
        <Text style={styles.headerTitle}>{existingEvent ? t("Редактирование даты") : t("Новая дата")}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.form}>
        <AppInput
          label={t("Название")}
          placeholder={t("Например, наша годовщина")}
          value={title}
          onChangeText={setTitle}
          autoCapitalize="sentences"
          maxLength={80}
        />

        <AppInput
          label={t("Описание")}
          placeholder={t("Добавьте детали, планы или важное напоминание")}
          value={description}
          onChangeText={setDescription}
          autoCapitalize="sentences"
          multiline
          maxLength={2000}
          style={styles.description}
        />

        <View style={styles.field}>
          <Text style={styles.label}>{t("Дата")}</Text>
          <AppButton
            label={formatRelationshipDate(eventDate)}
            variant="secondary"
            onPress={() => setShowDatePicker(true)}
          />
          <AppDatePicker
            visible={showDatePicker}
            value={eventDate}
            title={t("Дата события")}
            onSelect={setEventDate}
            onClose={() => setShowDatePicker(false)}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>{t("Повторение")}</Text>
          <SegmentedControl
            value={recurrence}
            onChange={setRecurrence}
            options={[
              { label: t("Один раз"), value: 'none' },
              { label: t("Каждый год"), value: 'yearly' },
            ]}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>{t("Категория")}</Text>
          <DateCategoryPicker value={category} onChange={setCategory} />
        </View>

        <EntityIconPicker kind="date" value={icon} onChange={(value) => { setIcon(value); void Haptics.selectionAsync(); }} />

        <View style={styles.field}>
          <Text style={styles.label}>{t("Напоминания")}</Text>
          <View style={styles.reminderCard}>
            <View style={styles.reminderHeader}>
              <View style={styles.reminderIcon}>
                <AppIcon name="notifications-outline" size={21} color={colors.primary} />
              </View>
              <View style={styles.reminderCopy}>
                <Text style={styles.reminderTitle}>{t("Напомнить об этой дате")}</Text>
                <Text style={styles.reminderSubtitle}>{t("Уведомления придут на это устройство")}</Text>
              </View>
              <Switch
                accessibilityLabel={t("Напомнить об этой дате")}
                value={reminderEnabled}
                disabled={remindersInitializing}
                onValueChange={(value) => void changeReminderEnabled(value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
              />
            </View>

            <AnimatedCollapsible expanded={reminderEnabled} style={styles.reminderOptions}>
                <Text style={styles.reminderOptionsLabel}>{t("Когда напомнить")}</Text>
                {notifications.map((item, index) => (
                  <View key={index} style={styles.field}>
                    <AppInput
                      label=""
                      accessibilityLabel={`${t('Текст уведомления')} ${index + 1}`}
                      placeholder={t("Текст уведомления")}
                      value={item.text ?? ''}
                      maxLength={200}
                      autoCapitalize="sentences"
                      onChangeText={(text) => setNotifications((current) => current.map((notification, position) =>
                        position === index ? { ...notification, text } : notification))}
                    />
                    <AppButton
                      label={formatRelationshipDate(item.date)}
                      variant="secondary"
                      onPress={() => { setEditingReminder(index); setReminderDatePicker(true); }}
                    />
                    <AppButton
                      label={item.time}
                      variant="secondary"
                      onPress={() => { setEditingReminder(index); setShowTimePicker(true); }}
                    />
                    <AppButton label={t("Удалить уведомление")} variant="ghost"
                      onPress={() => setNotifications((current) => current.filter((_, position) => position !== index))} />
                  </View>
                ))}
                {notifications.length < 4 ? (
                  <AppButton label={t("Настроить день")} variant="secondary" onPress={() => {
                    setEditingReminder(notifications.length);
                    setNotifications((current) => [...current, { date: deadline, time: '10:00' }]);
                    setReminderDatePicker(true);
                  }} />
                ) : null}
                <AppDatePicker
                  visible={reminderDatePicker}
                  title={t("День уведомления")}
                  maximumDate={deadline}
                  value={notifications[editingReminder ?? -1]?.date ?? deadline}
                  onSelect={(date) => {
                    updateReminder({ date });
                    setShowTimePicker(true);
                  }}
                  onClose={() => setReminderDatePicker(false)}
                />
                <AppTimePicker
                  visible={showTimePicker}
                  value={notifications[editingReminder ?? -1]?.time ?? '10:00'}
                  onSelect={(time) => updateReminder({ time })}
                  onClose={() => setShowTimePicker(false)}
                />
            </AnimatedCollapsible>
          </View>
        </View>

        <AppButton
          label={existingEvent ? t("Сохранить изменения") : t("Добавить дату")}
          onPress={() => void save()}
          loading={loading}
          disabled={remindersInitializing}
        />
        {existingEvent ? <AppButton label={t("Удалить дату")} variant="danger" onPress={confirmDelete} /> : null}
      </View>
    </AppScreen>
  );
}

const styles = createThemedStyles({
  timeField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xxxl,
  },
  headerTitle: {
    ...typography.cardTitle,
    color: colors.text,
  },
  headerSpacer: {
    width: 44,
  },
  form: {
    gap: spacing.xxl,
  },
  field: {
    gap: spacing.sm,
  },
  label: {
    ...typography.label,
    color: colors.text,
  },
  description: {
    minHeight: 108,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    textAlignVertical: 'top',
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  iconChoice: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.softAccent,
  },
  iconChoiceSelected: {
    backgroundColor: colors.primary,
  },
  reminderCard: {
    overflow: 'hidden',
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  reminderIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.softAccent,
  },
  reminderCopy: {
    flex: 1,
    gap: 2,
  },
  reminderTitle: {
    ...typography.body,
    color: colors.text,
  },
  reminderSubtitle: {
    ...typography.caption,
    color: colors.muted,
  },
  reminderOptions: {
    gap: spacing.md,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  reminderOptionsLabel: {
    ...typography.label,
    color: colors.text,
  },
  offsets: {
    gap: spacing.sm,
  },
  offsetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
  },
  offsetOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.softAccent,
  },
  offsetLabel: {
    ...typography.body,
    color: colors.muted,
  },
  offsetLabelSelected: {
    color: colors.text,
  },
  pressed: {
    opacity: 0.76,
  },
});
