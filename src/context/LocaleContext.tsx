import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, PropsWithChildren, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/context/AppContext';
import { setTranslationLanguage } from '@/i18n';
import { createLanguageSync } from '@/lib/languageSync';

export type AppLanguage = 'ru' | 'en';
const STORAGE_KEY = 'duet:language';
const deviceLanguage: AppLanguage = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith('en') ? 'en' : 'ru';
const LocaleContext = createContext<{ language: AppLanguage; setLanguage: (language: AppLanguage) => Promise<void>; storageWarning: boolean } | null>(null);

export function LocaleProvider({ children }: PropsWithChildren) {
  const { user } = useApp();
  const [language, setLanguageState] = useState<AppLanguage>(deviceLanguage);
  const [ready, setReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const syncRef = useRef<ReturnType<typeof createLanguageSync> | null>(null);

  setTranslationLanguage(language);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (active && (saved === 'ru' || saved === 'en')) {
        setTranslationLanguage(saved);
        setLanguageState(saved);
      }
    }).catch((error) => {
      console.warn('Could not read preferred language:', error);
    }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user || !supabase) return;
    const client = supabase;
    const sync = createLanguageSync(async (next) => {
      const { error } = await client.rpc('set_app_language', { p_language: next });
      if (error) throw error;
    }, (error) => console.warn('Could not sync preferred language:', error));
    syncRef.current = sync;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync.retry();
    });
    const onOnline = () => sync.retry();
    if (Platform.OS === 'web') globalThis.addEventListener?.('online', onOnline);
    return () => {
      sync.dispose();
      syncRef.current = null;
      subscription.remove();
      if (Platform.OS === 'web') globalThis.removeEventListener?.('online', onOnline);
    };
  }, [user?.id]);

  useEffect(() => {
    if (ready && user) syncRef.current?.request(language);
  }, [language, ready, user?.id]);

  async function setLanguage(next: AppLanguage) {
    setTranslationLanguage(next);
    setLanguageState(next);
    setStorageWarning(false);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, next);
    } catch (error) {
      console.warn('Could not save preferred language:', error);
      setStorageWarning(true);
    }
  }

  if (!ready) return null;
  return <LocaleContext.Provider value={{ language, setLanguage, storageWarning }}>
    {children}
  </LocaleContext.Provider>;
}

export function useLocale() {
  const value = useContext(LocaleContext);
  if (!value) throw new Error('useLocale must be used inside LocaleProvider');
  return value;
}
