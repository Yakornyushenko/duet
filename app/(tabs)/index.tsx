import { useLocale } from '@/context/LocaleContext';
import { t, translatePair } from '@/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppIcon } from '@/components/AppIcon';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppScreen } from '@/components/AppScreen';
import { DateCard } from '@/components/DateCard';
import { InvitePartnerCallout } from '@/components/InvitePartnerCallout';
import { PairAvatars } from '@/components/PairAvatars';
import { ProfilePhotoModal } from '@/components/ProfilePhotoModal';
import { RelationshipDateEditor } from '@/components/RelationshipDateEditor';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/context/DialogContext';
import { quotedAppName } from '@/config/app';
import { useReminders } from '@/context/ReminderContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { getPlannedReminderLabel } from '@/services/reminders';
import { DailyQuestionState, questionRequest } from '@/services/dailyQuestions';
import { useThemeImage } from '@/theme/images';
import { colors, createThemedStyles, radii, shadow, spacing, typography } from '@/theme/tokens';
import { formatRelationshipDate, getRelationshipDuration, getUpcomingEvents } from '@/utils/dates';

export default function HomeScreen() {
  useLocale();
  const wishesEnvelope = useThemeImage('wishesEnvelope');
  const { user, couple, events, welcomePending, dismissWelcome } = useApp();
  const { showDialog } = useDialog();
  const welcomeShown = useRef<string | null>(null);
  const notificationOfferStarted = useRef<string | null>(null);
  const intimateOfferStarted = useRef<string | null>(null);
  const [welcomeAcknowledgedFor, setWelcomeAcknowledgedFor] = useState<string | null>(null);
  const { plannedReminders, initializing: remindersInitializing, enabled: remindersEnabled, permissionStatus, setEnabled: setRemindersEnabled } = useReminders();
  const [relationshipDateEditorVisible, setRelationshipDateEditorVisible] = useState(false);
  const [photoPickerVisible, setPhotoPickerVisible] = useState(false);
  const [openingReminders, setOpeningReminders] = useState(false);
  const [bellPressed, setBellPressed] = useState(false);
  const reminderTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focused = useIsFocused();
  const { isDesktop } = useResponsiveLayout();

  const offerIntimateQuestions = async () => {
    if (!user || Platform.OS === 'web' || intimateOfferStarted.current === user.id) return;
    intimateOfferStarted.current = user.id;
    const key = `duet:intimate-question-onboarding:${user.id}`;
    try {
      if (await AsyncStorage.getItem(key)) return;
      const state = await questionRequest<DailyQuestionState>('daily_question_state');
      if (state.preferences.intimate) {
        await AsyncStorage.setItem(key, '1');
        return;
      }
      showDialog({
        title: translatePair('Вопросы для взрослых 18+', 'Intimate questions 18+'),
        message: translatePair(
          'Хотите получать личные вопросы в «Вопросе дня»? Они доступны только совершеннолетним и появятся, если оба партнёра подтвердят согласие. Если уведомления разрешены, в них не будет текста личного вопроса. Вы сможете отключить эту категорию в любой момент.',
          'Would you like intimate questions in the daily question? They are only for adults and appear only after both partners consent. If notifications are allowed, they never show the intimate question text. You can turn this category off at any time.',
        ),
        dismissible: false,
        actions: [
          { label: translatePair('Мне есть 18, включить', 'I am 18+, enable'), onPress: async () => {
            try {
              await questionRequest('set_question_preferences', {
                p_patch: { intimate: true, adult_confirmed: true, enabled: true, introduced: true },
              });
              await AsyncStorage.setItem(key, '1');
            } catch (error) {
              intimateOfferStarted.current = null;
              showDialog({
                title: translatePair('Не удалось сохранить согласие', 'Could not save consent'),
                message: error instanceof Error ? error.message : translatePair('Попробуйте ещё раз позже.', 'Please try again later.'),
              });
            }
          } },
          { label: translatePair('Не сейчас', 'Not now'), variant: 'ghost', onPress: () => {
            void AsyncStorage.setItem(key, '1').catch(error => console.warn('Could not save intimate question onboarding choice:', error));
          } },
        ],
      });
    } catch (error) {
      intimateOfferStarted.current = null;
      console.warn('Could not load intimate question onboarding state:', error);
    }
  };

  const offerNotifications = async () => {
    if (!user || Platform.OS === 'web' || remindersInitializing || notificationOfferStarted.current === user.id) return;
    notificationOfferStarted.current = user.id;
    const key = `duet:notification-onboarding:${user.id}`;
    try {
      if (await AsyncStorage.getItem(key) || remindersEnabled || permissionStatus === 'denied' || permissionStatus === 'unavailable') {
        await offerIntimateQuestions();
        return;
      }
      showDialog({
        showIcon: false,
        message: translatePair(
          'Для работы всех функций приложения требуется разрешение на отправку уведомлений.',
          'Permission to send notifications is required for all app features to work.',
        ),
        dismissible: false,
        actions: [
          { label: translatePair('Хорошо', 'OK'), onPress: async () => {
            try {
              await setRemindersEnabled(true);
              await AsyncStorage.setItem(key, '1');
              await offerIntimateQuestions();
            } catch (error) {
              notificationOfferStarted.current = null;
              showDialog({
                title: translatePair('Не удалось включить уведомления', 'Could not enable notifications'),
                message: error instanceof Error ? error.message : translatePair('Попробуйте ещё раз позже.', 'Please try again later.'),
              });
            }
          } },
        ],
      });
    } catch (error) {
      notificationOfferStarted.current = null;
      console.warn('Could not load notification onboarding state:', error);
    }
  };

  useEffect(() => {
    if (!focused || !user || !couple || !welcomePending || welcomeShown.current === user.id) return;
    welcomeShown.current = user.id;
    showDialog({
      title: `Добро пожаловать в ${quotedAppName}!`,
      showIcon: false,
      message: 'Загляните в «Ещё» → «Профиль»: там можно добавить фото, настроить уведомления и их звук, выбрать оформление приложения.\n\nВ «Вопросе дня» есть личные вопросы 18+. Они включаются отдельно и доступны только с согласия обоих совершеннолетних партнёров.',
      dismissible: false,
      actions: [
        { label: 'Открыть профиль', onPress: () => { setWelcomeAcknowledgedFor(user.id); void offerNotifications(); router.push('/profile'); } },
        { label: 'Понятно', variant: 'ghost', onPress: () => { setWelcomeAcknowledgedFor(user.id); } },
        { label: 'Больше не показывать', variant: 'ghost', onPress: async () => {
          try {
            await dismissWelcome();
            setWelcomeAcknowledgedFor(user.id);
          } catch {
            showDialog({
              title: 'Не удалось сохранить настройку',
              message: 'Проверьте подключение к интернету. При следующем входе подсказка может появиться снова.',
              tone: 'warning',
            });
          }
        } },
      ],
    });
  }, [focused, user, couple, welcomePending, dismissWelcome, showDialog]);

  useEffect(() => {
    if (focused && user && couple && (!welcomePending || welcomeAcknowledgedFor === user.id) && !remindersInitializing) void offerNotifications();
  }, [focused, user?.id, couple?.id, welcomePending, welcomeAcknowledgedFor, remindersInitializing, remindersEnabled, permissionStatus]);

  useEffect(() => {
    setOpeningReminders(false);
    setBellPressed(false);
    return () => {
      if (reminderTimer.current !== null) {
        clearTimeout(reminderTimer.current);
        reminderTimer.current = null;
      }
    };
  }, [focused]);

  useEffect(() => {
    if (!openingReminders || !focused) return;
    // Start the delay after the highlighted icon has been committed.
    reminderTimer.current = setTimeout(() => {
      reminderTimer.current = null;
      router.push('/reminders');
    }, 30);
    return () => {
      if (reminderTimer.current !== null) {
        clearTimeout(reminderTimer.current);
        reminderTimer.current = null;
      }
    };
  }, [openingReminders, focused]);
  const upcomingEvents = getUpcomingEvents(events);
  const nextEvent = upcomingEvents[0];
  const otherEvents = upcomingEvents.slice(1, 5);
  const wishesTitle = couple?.partnerName ? t("Наши желания") : t("Желания");

  if (!user || !couple) {
    return null;
  }
  const relationshipDuration = couple.relationshipStartedAt
    ? getRelationshipDuration(couple.relationshipStartedAt)
    : null;

  return (
    <AppScreen wide>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Настроить фото профиля")}
          accessibilityHint={t("Открыть выбор фото профиля")}
          onPress={() => setPhotoPickerVisible(true)}
          style={({ pressed }) => [styles.coupleIdentity, pressed && styles.identityPressed]}
        >
          <PairAvatars
            firstName={user.displayName}
            secondName={couple.partnerName}
            firstPhotoUrl={user.avatarUrl}
            secondPhotoUrl={couple.partnerAvatarUrl}
          />
          <View style={styles.identityCopy}>
            <Text style={styles.eyebrow}>{couple.partnerName ? t("Наше пространство") : t("Моё пространство")}</Text>
            <Text style={styles.coupleName} numberOfLines={1} ellipsizeMode="tail">{user.displayName}{couple.partnerName ? ` + ${couple.partnerName}` : ''}</Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Уведомления")}
          onPressIn={() => setBellPressed(true)}
          onPressOut={() => setBellPressed(false)}
          onPress={() => {
            setOpeningReminders(true);
          }}
          style={styles.iconButton}
        >
            <AppIcon
              name="notifications-outline"
              size={22}
              color={bellPressed || openingReminders ? colors.primary : colors.secondary}
            />
        </Pressable>
      </View>

      <ProfilePhotoModal visible={photoPickerVisible} onClose={() => setPhotoPickerVisible(false)} />

      {!couple.partnerName && (
        <View style={styles.partnerInvite}>
          <InvitePartnerCallout onPress={() => router.push('/pair')} />
        </View>
      )}
      <View style={isDesktop && styles.desktopDashboard}>
      <View style={styles.primaryColumn}>
      <View style={styles.hero}>
        <View style={[styles.daySummary, isDesktop && styles.desktopDaySummary]}>
        {couple.relationshipStartedAt && relationshipDuration ? <>
        <Text style={styles.eyebrow}>{t("Мы вместе уже")}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("Изменить дату начала отношений")}
          onPress={() => setRelationshipDateEditorVisible(true)}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Text style={styles.dayCount} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72}>
            {relationshipDuration.valueLabel}
          </Text>
          <Text style={[styles.dayLabel, relationshipDuration.detailLabel && styles.dayLabelCompact]}>
            {relationshipDuration.unitLabel}
          </Text>
          {relationshipDuration.detailLabel ? <Text style={styles.durationDetail}>{relationshipDuration.detailLabel}</Text> : null}
        </Pressable>
        <Text style={styles.heroDate}>{"" + t("С") + " "}{formatRelationshipDate(couple.relationshipStartedAt)}</Text>
        </> : <AppButton label={t("Добавить дату начала отношений")} variant="ghost" onPress={() => setRelationshipDateEditorVisible(true)} />}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={wishesTitle}
          accessibilityHint={t("Открыть общие и личные списки желаний")}
          onPress={() => router.push('/wishlists')}
          style={({ pressed }) => [styles.wishlists, isDesktop && styles.desktopWishlists, pressed && styles.pressed]}
        >
          <Text style={styles.wishesTitle}>{wishesTitle}</Text>
          <View style={styles.envelopeFrame}>
            <Image source={wishesEnvelope} style={styles.envelope} resizeMode="contain" accessible={false} />
          </View>
        </Pressable>
      </View>

      <RelationshipDateEditor
        visible={relationshipDateEditorVisible}
        onClose={() => setRelationshipDateEditorVisible(false)}
      />

      {nextEvent ? (
        <DateCard
          event={nextEvent}
          highlighted
          onPress={() => router.push({ pathname: '/date', params: { id: nextEvent.id } })}
        />
      ) : (
        <View style={styles.emptyCard}>
          <AppIcon name="calendar-outline" size={28} color={colors.primary} />
          <View style={styles.emptyCopy}>
            <Text style={styles.cardTitle}>{t("Добавьте вашу первую дату")}</Text>
            <Text style={styles.muted}>{t("Годовщина, поездка или любой важный для вас день.")}</Text>
          </View>
          <AppButton label={t("Добавить дату")} onPress={() => router.push('/date-form')} />
        </View>
      )}
      </View>

      <View style={styles.secondaryColumn}>
      {otherEvents.length ? (
        <View style={[styles.section, isDesktop && styles.desktopSection]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t("Ближайшие")}</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/dates')}>
              <Text style={styles.link}>{t("Все даты")}</Text>
            </Pressable>
          </View>
          <View style={styles.eventList}>
            {otherEvents.map((event) => (
              <DateCard
                key={event.id}
                event={event}
                reminderLabel={getPlannedReminderLabel(plannedReminders, event.id)}
                onPress={() => router.push({ pathname: '/date', params: { id: event.id } })}
              />
            ))}
          </View>
        </View>
      ) : nextEvent ? (
        <View style={[styles.addDateAction, isDesktop && styles.desktopAddDateAction]}>
          <AppButton label={t("Добавить ещё одну дату")} variant="secondary" onPress={() => router.push('/date-form')} />
        </View>
      ) : null}
      </View>
      </View>
    </AppScreen>
  );
}

const styles = createThemedStyles({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.xxxl,
  },
  coupleIdentity: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexShrink: 1,
  },
  identityPressed: {
    opacity: 0.68,
  },
  identityCopy: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    ...typography.caption,
    color: colors.muted,
  },
  coupleName: {
    ...typography.cardTitle,
    color: colors.text,
  },
  iconButton: {
    flexShrink: 0,
    width: 44,
    height: 44,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.softAccent,
  },
  partnerInvite: {
    marginBottom: spacing.xxl,
  },
  desktopDashboard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xxxl,
  },
  primaryColumn: {
    flex: 1,
    minWidth: 0,
  },
  secondaryColumn: {
    flex: 1,
    minWidth: 0,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xxxl,
  },
  daySummary: { flex: 1, minWidth: 0 },
  desktopDaySummary: { flex: 0.8 },
  wishlists: { flex: 1, minWidth: 0, overflow: 'hidden', alignItems: 'center', gap: 0, paddingVertical: spacing.md },
  desktopWishlists: { flex: 1.2, paddingVertical: 0 },
  wishesTitle: { ...typography.body, fontWeight: '500', color: colors.secondary, textAlign: 'center' },
  envelopeFrame: { alignSelf: 'stretch', aspectRatio: 1.8, overflow: 'hidden' },
  envelope: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  dayCount: {
    fontSize: 68,
    lineHeight: 74,
    letterSpacing: -3,
    fontWeight: '700',
    color: colors.text,
  },
  dayLabel: {
    ...typography.sectionTitle,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  dayLabelCompact: {
    marginBottom: 0,
  },
  durationDetail: {
    ...typography.label,
    color: colors.secondary,
    marginBottom: spacing.sm,
  },
  heroDate: {
    ...typography.body,
    color: colors.muted,
  },
  section: {
    gap: spacing.md,
    marginTop: spacing.xxxl,
  },
  desktopSection: {
    marginTop: 0,
  },
  addDateAction: {
    marginTop: spacing.xxxl,
  },
  desktopAddDateAction: {
    marginTop: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },
  link: {
    ...typography.label,
    color: colors.primary,
  },
  eventList: {
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.68,
  },
  emptyCard: {
    ...shadow,
    alignItems: 'center',
    gap: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xxl,
  },
  emptyCopy: {
    alignSelf: 'stretch',
    gap: spacing.xs,
  },
  cardTitle: {
    ...typography.cardTitle,
    color: colors.text,
    textAlign: 'center',
  },
  muted: {
    ...typography.body,
    color: colors.muted,
    textAlign: 'center',
  },
});
