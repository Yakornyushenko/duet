import { t } from '@/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { AppState, Platform } from 'react-native';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { useApp } from '@/context/AppContext';
import { DailyQuestionState, questionRequest } from '@/services/dailyQuestions';
import { useLocale } from '@/context/LocaleContext';
import {
  addNotificationResponseListener,
  addPushTokenListener,
  configureDateUpdatesChannel,
  configureWishChannel,
  configureQuestionChannel,
  getExpoPushToken,
  getLastNotificationResponseTarget,
  getNotificationPermission,
} from '@/services/notificationApi';
import {
  defaultReminderPreferences,
  EventReminderSettings,
  getEventReminderSettings,
  getPlannedReminders,
  getReminderPermissionStatus,
  normalizeReminderPreferences,
  openReminderNotificationSettings,
  PlannedReminder,
  ReminderPermissionStatus,
  ReminderPreferences,
  requestReminderPermission,
  syncScheduledReminders,
} from '@/services/reminders';
import { registerWishPushDevice } from '@/services/wishes';

type ReminderContextValue = {
  initializing: boolean;
  enabled: boolean;
  permissionStatus: ReminderPermissionStatus;
  plannedReminders: PlannedReminder[];
  getEventSettings: (eventId?: string) => EventReminderSettings;
  setEnabled: (enabled: boolean) => Promise<boolean>;
  saveEventSettings: (eventId: string, settings: EventReminderSettings) => Promise<void>;
  removeEventSettings: (eventId: string) => Promise<void>;
  openSystemSettings: () => Promise<void>;
};

const ReminderContext = createContext<ReminderContextValue | null>(null);

function getStorageKey(userId: string): string {
  return `duet:reminders:${userId}`;
}

export function ReminderProvider({ children }: PropsWithChildren) {
  const { language } = useLocale();
  const { user, couple, events, initializing: appInitializing } = useApp();
  const [preferences, setPreferences] = useState<ReminderPreferences>(defaultReminderPreferences);
  const preferencesRef = useRef(defaultReminderPreferences);
  const syncQueueRef = useRef(Promise.resolve());
  const pendingOpenTarget = useRef<{ type: 'event' | 'wish' | 'question'; id: string } | null>(null);
  const lastOpenedTarget = useRef<{ key: string; at: number } | null>(null);
  const [openTargetRevision, setOpenTargetRevision] = useState(0);
  const [permissionStatus, setPermissionStatus] = useState<ReminderPermissionStatus>('undetermined');
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    if (initializing || !user || !couple || permissionStatus !== 'granted') return;
    let active = true;
    let running = false;
    let completed = false;
    const enableDailyQuestions = async () => {
      if (!active || running || completed) return;
      running = true;
      try {
        // Read from the server: a cached default must not override a user's choice.
        const state = await questionRequest<DailyQuestionState>('daily_question_state');
        if (!active) return;
        if (!state.preferences.introduced) {
          await questionRequest('set_question_preferences', {
            p_patch: { enabled: true, push_enabled: true, introduced: true },
          });
        }
        completed = true;
      } catch (error) {
        console.warn('Не удалось включить вопрос дня', error);
      } finally {
        running = false;
      }
    };
    void enableDailyQuestions();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void enableDailyQuestions();
    });
    return () => { active = false; subscription.remove(); };
  }, [initializing, user?.id, couple?.id, permissionStatus]);

  const refreshPermissionStatus = useCallback(async () => {
    const status = await getReminderPermissionStatus();
    setPermissionStatus(status);
    return status;
  }, []);

  useEffect(() => {
    let active = true;

    const loadPreferences = async () => {
      setInitializing(true);
      if (!user) {
        preferencesRef.current = defaultReminderPreferences;
        setPreferences(defaultReminderPreferences);
        setInitializing(false);
        return;
      }

      try {
        const stored = await AsyncStorage.getItem(getStorageKey(user.id));
        if (active) {
          const nextPreferences = normalizeReminderPreferences(stored ? JSON.parse(stored) : null);
          preferencesRef.current = nextPreferences;
          setPreferences(nextPreferences);
          await refreshPermissionStatus();
        }
      } catch (error) {
        console.error(t("Не удалось загрузить настройки напоминаний"), error);
        if (active) {
          preferencesRef.current = defaultReminderPreferences;
          setPreferences(defaultReminderPreferences);
        }
      } finally {
        if (active) {
          setInitializing(false);
        }
      }
    };

    void loadPreferences();
    return () => {
      active = false;
    };
  }, [refreshPermissionStatus, user?.id]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshPermissionStatus();
      }
    });
    return () => subscription.remove();
  }, [refreshPermissionStatus]);

  useEffect(() => {
    if (initializing) {
      return;
    }
    syncQueueRef.current = syncQueueRef.current
      .then(() => syncScheduledReminders(events, preferences))
      .catch((error) => {
        console.error(t("Не удалось обновить напоминания"), error);
      });
  }, [events, initializing, preferences, language]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void Promise.all([
      configureWishChannel(),
      configureDateUpdatesChannel(),
      configureQuestionChannel(),
    ]).catch((error) => console.warn('Could not configure notification channels:', error));
  }, [language]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    const queueTarget = (target: { type: 'event' | 'wish' | 'question'; id: string }) => {
      pendingOpenTarget.current = target;
      setOpenTargetRevision((revision) => revision + 1);
    };

    let active = true;
    const subscription = addNotificationResponseListener(queueTarget);
    void getLastNotificationResponseTarget().then((target) => {
      if (active && target) {
        queueTarget(target);
      }
    }).catch((error) => console.warn('Could not read notification response:', error));
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const target = pendingOpenTarget.current;
    if (!target || appInitializing || !user || !couple) return;
    pendingOpenTarget.current = null;
    const key = `${target.type}:${target.id}`;
    const previous = lastOpenedTarget.current;
    if (previous?.key === key && Date.now() - previous.at < 1500) return;
    lastOpenedTarget.current = { key, at: Date.now() };
    if (target.type === 'question') {
      router.push({ pathname: '/daily-question', params: { id: target.id } });
    } else if (target.type === 'wish') {
      router.push({ pathname: '/wish', params: { id: target.id, fromNotification: '1' } });
    } else {
      router.push({ pathname: '/date', params: { id: target.id } });
    }
  }, [appInitializing, couple?.id, openTargetRevision, user?.id]);

  useEffect(() => {
    if (Platform.OS === 'web' || !user) {
      return;
    }

    let active = true;
    const register = async () => {
      const permission = await getNotificationPermission();
      if (!active || !permission.granted) {
        return;
      }
      const token = await getExpoPushToken();
      if (!active || !token) {
        return;
      }
      try {
        await registerWishPushDevice(token);
      } catch (error) {
        console.warn(t("Не удалось зарегистрировать устройство для желаний"), error);
      }
    };

    // Register immediately, then keep the device token in sync when it rotates.
    void register().catch((error) => console.warn(t("Не удалось подготовить push-уведомления"), error));
    const tokenSubscription = addPushTokenListener((token) => {
      void registerWishPushDevice(token).catch((error) => {
        console.warn(t("Не удалось обновить push-токен для желаний"), error);
      });
    });

    return () => {
      active = false;
      tokenSubscription.remove();
    };
  }, [user?.id, permissionStatus]);

  const storePreferences = useCallback(async (
    update: (current: ReminderPreferences) => ReminderPreferences,
  ) => {
    const nextPreferences = update(preferencesRef.current);
    preferencesRef.current = nextPreferences;
    setPreferences(nextPreferences);
    if (user) {
      await AsyncStorage.setItem(getStorageKey(user.id), JSON.stringify(nextPreferences));
    }
  }, [user]);

  const value = useMemo<ReminderContextValue>(() => ({
    initializing,
    enabled: preferences.enabled && permissionStatus === 'granted',
    permissionStatus,
    plannedReminders: getPlannedReminders(events, preferences),
    getEventSettings: (eventId) => getEventReminderSettings(preferences, eventId),
    setEnabled: async (enabled) => {
      if (enabled) {
        const granted = await requestReminderPermission();
        setPermissionStatus(granted ? 'granted' : 'denied');
        if (!granted) {
          return false;
        }
      }
      await storePreferences((current) => ({ ...current, enabled }));
      return true;
    },
    saveEventSettings: async (eventId, settings) => {
      await storePreferences((current) => ({
        ...current,
        events: { ...current.events, [eventId]: settings },
      }));
    },
    removeEventSettings: async (eventId) => {
      await storePreferences((current) => {
        const nextEvents = { ...current.events };
        delete nextEvents[eventId];
        return { ...current, events: nextEvents };
      });
    },
    openSystemSettings: openReminderNotificationSettings,
  }), [events, initializing, permissionStatus, preferences, storePreferences]);

  return <ReminderContext.Provider value={value}>{children}</ReminderContext.Provider>;
}

export function useReminders() {
  const context = useContext(ReminderContext);
  if (!context) {
    throw new Error(t("useReminders должен использоваться внутри ReminderProvider"));
  }
  return context;
}
