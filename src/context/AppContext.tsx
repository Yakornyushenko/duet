import { t } from '@/i18n';
import { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { AppState as NativeAppState } from 'react-native';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { clearLocalSession, isSessionEnabled, revokeRemoteSession, supabase } from '@/lib/supabase';
import { clearDataCache, writeCachedData } from '@/lib/dataCache';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addEventRemote,
  createCoupleRemote,
  deleteAccountRemote,
  deleteEventRemote,
  joinEmptyCoupleRemote,
  joinCoupleRemote,
  JoinCategory,
  loadCachedRemoteWorkspace,
  loadRemoteWorkspace,
  RemoteWorkspace,
  resendSignUpConfirmationRemote,
  signInRemote,
  signUpRemote,
  updateDisplayNameRemote,
  updateProfilePhotoRemote,
  updateEventRemote,
  updateRelationshipDateRemote,
  workspaceCacheKey,
} from '@/services/backend';
import { AppUser, Couple, DateEvent, DateEventInput, DateCategoryOption } from '@/types/domain';
import { isAuthConfirmationLink } from '@/utils/authLink';
import { useDialog } from '@/context/DialogContext';

type AppState = {
  user: AppUser | null;
  couple: Couple | null;
  events: DateEvent[];
  categories: DateCategoryOption[];
};

type AppContextValue = AppState & {
  welcomePending: boolean;
  dismissWelcome: () => Promise<void>;
  initializing: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string, legalAccepted: boolean) => Promise<boolean>;
  resendSignUpConfirmation: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  createCouple: () => Promise<void>;
  updateRelationshipDate: (relationshipStartedAt: string) => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
  updateProfilePhoto: (avatarPath: string | null) => Promise<void>;
  joinCouple: (token: string, categories: JoinCategory[]) => Promise<void>;
  joinEmptyCouple: (token: string) => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  addEvent: (input: DateEventInput) => Promise<DateEvent>;
  updateEvent: (id: string, input: DateEventInput) => Promise<DateEvent>;
  deleteEvent: (id: string) => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

function isRejectedSession(error: { status?: number } | null): boolean {
  return error?.status === 400 || error?.status === 401 || error?.status === 403;
}

export function AppProvider({ children }: PropsWithChildren) {
  const { showDialog } = useDialog();
  const [user, setUser] = useState<AppUser | null>(null);
  const [couple, setCouple] = useState<Couple | null>(null);
  const [events, setEvents] = useState<DateEvent[]>([]);
  const [categories, setCategories] = useState<DateCategoryOption[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [initializing, setInitializing] = useState(true);
  const workspaceRequest = useRef(0);

  const clearWorkspace = useCallback(() => {
    workspaceRequest.current += 1;
    setSession(null);
    setUser(null);
    setCouple(null);
    setEvents([]);
    setCategories([]);
  }, []);

  const clearRejectedSession = useCallback(async () => {
    clearWorkspace();
    void supabase?.removeAllChannels();
    await clearLocalSession().catch((error) => {
      console.warn(t("Не удалось полностью очистить недействительную сессию"), error);
    });
    await AsyncStorage.clear().catch((error) => {
      console.warn(t("Не удалось полностью очистить локальные данные удалённого аккаунта"), error);
    });
  }, [clearWorkspace]);

  const applyWorkspaceState = useCallback((workspace: RemoteWorkspace) => {
    // Preserve references when server data did not change. In particular, avoid
    // re-scheduling every local reminder on a profile/couple refresh.
    setUser((current) => JSON.stringify(current) === JSON.stringify(workspace.user) ? current : workspace.user);
    setCouple((current) => JSON.stringify(current) === JSON.stringify(workspace.couple) ? current : workspace.couple);
    setEvents((current) => JSON.stringify(current) === JSON.stringify(workspace.events) ? current : workspace.events);
    setCategories((current) => JSON.stringify(current) === JSON.stringify(workspace.categories) ? current : workspace.categories);
  }, []);

  const applyRemoteWorkspace = useCallback(async (activeSession: Session) => {
    const request = ++workspaceRequest.current;
    const workspace = await loadRemoteWorkspace(activeSession);
    if (request !== workspaceRequest.current || !isSessionEnabled()) return;
    applyWorkspaceState(workspace);
  }, [applyWorkspaceState]);

  const applyCachedWorkspace = useCallback(async (activeSession: Session): Promise<boolean> => {
    const request = ++workspaceRequest.current;
    const workspace = await loadCachedRemoteWorkspace(activeSession.user.id);
    if (!workspace || request !== workspaceRequest.current || !isSessionEnabled()) return false;
    applyWorkspaceState(workspace);
    return true;
  }, [applyWorkspaceState]);

  const verifyAccountSession = useCallback(async () => {
    const client = supabase;
    if (!client) {
      clearWorkspace();
      return;
    }

    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) {
      if (isRejectedSession(sessionError)) {
        await clearRejectedSession();
        return;
      }
      throw sessionError;
    }

    const activeSession = sessionData.session;
    if (!activeSession) {
      clearWorkspace();
      return;
    }

    const { data: userData, error: userError } = await client.auth.getUser(activeSession.access_token);
    const userMismatch = Boolean(userData.user && userData.user.id !== activeSession.user.id);
    if (userError || !userData.user || userMismatch) {
      if ((!userError && !userData.user) || isRejectedSession(userError) || userMismatch) {
        await clearRejectedSession();
        return;
      }
      setSession(activeSession);
      if (userError && await applyCachedWorkspace(activeSession)) return;
      throw userError;
    }

    setSession(activeSession);
    try {
      await applyRemoteWorkspace(activeSession);
    } catch (workspaceError) {
      // The account can be deleted between the first auth check and loading its
      // workspace. Recheck before treating this as an ordinary data/network error.
      const { data: recheckData, error: recheckError } = await client.auth.getUser(activeSession.access_token);
      if (!recheckData.user && (!recheckError || isRejectedSession(recheckError))) {
        await clearRejectedSession();
        return;
      }
      throw workspaceError;
    }
  }, [applyCachedWorkspace, applyRemoteWorkspace, clearRejectedSession, clearWorkspace]);

  useEffect(() => {
    if (!user) return;
    void writeCachedData(workspaceCacheKey(user.id), { user, couple, events, categories });
  }, [categories, couple, events, user]);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setInitializing(false);
      return;
    }

    const initializeSession = async () => {
      try {
        await verifyAccountSession();
      } catch (error) {
        console.error(t("Не удалось восстановить сессию"), error);
        // A network/secure-storage failure must not destroy a migratable session.
        clearWorkspace();
      } finally {
        setInitializing(false);
      }
    };

    void initializeSession();

    const { data: listener } = client.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'INITIAL_SESSION') {
        return;
      }
      if (nextSession && !isSessionEnabled()) return;
      setSession(nextSession);
      if (!nextSession) {
        clearWorkspace();
        setInitializing(false);
        return;
      }
      if (event !== 'TOKEN_REFRESHED') {
        void applyRemoteWorkspace(nextSession).catch((error) => {
          console.error(t("Не удалось обновить данные аккаунта"), error);
        });
      }
    });

    return () => listener.subscription.unsubscribe();
  }, [clearWorkspace, verifyAccountSession]);

  useEffect(() => {
    if (!supabase) return;

    const foreground = NativeAppState.addEventListener('change', state => {
      if (state !== 'active') return;
      void verifyAccountSession().catch((error) => {
        console.warn(t("Не удалось проверить аккаунт при возврате в приложение"), error);
      });
    });
    return () => foreground.remove();
  }, [verifyAccountSession]);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    const handleAuthUrl = (url: string) => {
      if (!isAuthConfirmationLink(url)) return;
      showDialog({
        title: t("Подтверждение почты"),
        message: t("Если почта подтверждена, войдите с вашим email и паролем. Открытие ссылки не меняет текущий аккаунт."),
      });
    };

    void Linking.getInitialURL().then((url) => {
      if (url) {
        handleAuthUrl(url);
      }
    });

    const subscription = Linking.addEventListener('url', ({ url }) => handleAuthUrl(url));
    return () => subscription.remove();
  }, [showDialog]);

  const refreshWorkspace = useCallback(async () => {
    if (session) {
      await applyRemoteWorkspace(session);
    }
  }, [applyRemoteWorkspace, session]);

  useEffect(() => {
    const client = supabase;
    if (!client || !couple || !session) {
      return;
    }

    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        void refreshWorkspace().catch((error) => console.warn(t("Не удалось обновить данные пары"), error));
      }, 150);
    };
    const channel = client
      .channel(`couple-${couple.id}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'date_categories', filter: `couple_id=eq.${couple.id}` },
        scheduleRefresh)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'date_events', filter: `couple_id=eq.${couple.id}` },
        scheduleRefresh,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'couple_members', filter: `couple_id=eq.${couple.id}` },
        scheduleRefresh,
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'couple_members', filter: `user_id=eq.${session.user.id}` },
        scheduleRefresh,
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'couples', filter: `id=eq.${couple.id}` },
        scheduleRefresh,
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        scheduleRefresh,
      )
      .subscribe(status => { if (status === 'SUBSCRIBED') scheduleRefresh(); });
    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void client.removeChannel(channel);
    };
  }, [couple?.id, refreshWorkspace, session]);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      couple,
      events,
      categories,
      initializing,
      welcomePending: Boolean(session) && session?.user.user_metadata.welcome_pending !== false,
      dismissWelcome: async () => {
        if (!supabase) return;
        const { error } = await supabase.auth.updateUser({ data: { welcome_pending: false } });
        if (error) throw error;
      },
      signIn: async (email, password) => {
        await signInRemote(email.trim(), password);
      },
      signUp: async (name, email, password, legalAccepted) => {
        return signUpRemote(name.trim(), email.trim(), password, legalAccepted);
      },
      resendSignUpConfirmation: async (email) => {
        await resendSignUpConfirmationRemote(email.trim());
      },
      signOut: async () => {
        if (!supabase) {
          throw new Error(t("Supabase не настроен"));
        }
        const token = await AsyncStorage.getItem('duet:wish-push-token').catch(() => null);
        const accessToken = await clearLocalSession();
        clearWorkspace();
        await clearDataCache();
        void supabase.removeAllChannels();
        if (accessToken) void revokeRemoteSession(accessToken, token);
      },
      deleteAccount: async () => {
        await deleteAccountRemote();
        await clearLocalSession().catch((error) => {
          console.warn(t("Аккаунт удалён, но локальная сессия очищена не полностью"), error);
        });
        await AsyncStorage.clear().catch((error) => {
          console.warn(t("Аккаунт удалён, но локальные данные очищены не полностью"), error);
        });
        clearWorkspace();
        void supabase?.removeAllChannels();
      },
      createCouple: async () => {
        await createCoupleRemote();
        await refreshWorkspace();
      },
      updateRelationshipDate: async (relationshipStartedAt) => {
        await updateRelationshipDateRemote(relationshipStartedAt);
        setCouple((current) => current ? { ...current, relationshipStartedAt } : current);
      },
      updateDisplayName: async (displayName) => {
        if (!user) {
          throw new Error(t("Сначала войдите в аккаунт"));
        }
        const updatedDisplayName = await updateDisplayNameRemote(user.id, displayName.trim());
        setUser((current) => current ? { ...current, displayName: updatedDisplayName } : current);
      },
      updateProfilePhoto: async (avatarPath) => {
        if (!user) {
          throw new Error(t("Сначала войдите в аккаунт"));
        }
        const avatarUrl = await updateProfilePhotoRemote(user.id, avatarPath);
        setUser((current) => current ? { ...current, avatarPath, avatarUrl } : current);
      },
      joinCouple: async (token, categories) => {
        await joinCoupleRemote(token, categories);
        await refreshWorkspace();
      },
      joinEmptyCouple: async (token) => {
        await joinEmptyCoupleRemote(token);
        await refreshWorkspace();
      },
      refreshWorkspace,
      addEvent: async (input) => {
        if (!couple) {
          throw new Error(t("Сначала создайте пару"));
        }
        const created = await addEventRemote(couple.id, input);
        setEvents((current) => current.some((event) => event.id === created.id) ? current : [...current, created]);
        return created;
      },
      updateEvent: async (id, input) => {
        const updated = await updateEventRemote(id, input);
        setEvents((current) => current.map((event) => (event.id === id ? updated : event)));
        return updated;
      },
      deleteEvent: async (id) => {
        await deleteEventRemote(id);
        setEvents((current) => current.filter((event) => event.id !== id));
      },
    }),
    [couple, events, categories, initializing, refreshWorkspace, user, clearWorkspace, session],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error(t("useApp должен использоваться внутри AppProvider"));
  }
  return context;
}
